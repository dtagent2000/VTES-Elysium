#!/usr/bin/env node
'use strict';
/* ============================================================
   test-rules.js -- the rules module (elysium-rules.js) against the rulebook
   ------------------------------------------------------------
   Every section names the rulebook section it checks ([rulebook:<id>], the KRCG connector's ids; the text is at
   https://archon.vekn.net/help/rules). The rulebook's own worked examples are the fixtures where it has one.

   Run:  node test-rules.js            (no dependencies, no client, no DOM)
   ============================================================ */
const R = require(process.argv[2] ? require('path').resolve(process.argv[2]) : './elysium-rules.js');

let pass = 0, fail = 0; const failed = [];
function test(name, fn){ try { fn(); pass++; console.log('  \u2713 ' + name); } catch (e){ fail++; failed.push(name); console.log('  \u2717 ' + name + '\n       ' + (e.message || e)); } }
function eq(a, b, msg){ const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || 'not equal') + ' (got ' + x + ', want ' + y + ')'); }
function ok(c, msg){ if (!c) throw new Error(msg || 'assertion failed'); }

/* A five-seat table in turn order. Anna's prey is Bob, her predator is Erik. */
const T5 = { live:[1,2,3,4,5], name:{ 1:'Anna', 2:'Bob', 3:'Clara', 4:'David', 5:'Erik' }, bot:{} };
const T2 = { live:[1,2], name:{ 1:'Anna', 2:'Bob' }, bot:{} };
/* play a list of [who, line | {fact}] through read() and step(); returns the state */
function play(T, list, st){
  st = st || R.step(R.fresh(), 1, { k:'turn', seat:1 }, T);
  list.forEach(([by, x]) => { const f = typeof x === 'string' ? R.read(x) : x; if (typeof x === 'string' && !f) throw new Error('read() does not know: ' + x); st = R.step(st, by, f, T); });
  return st;
}
const say = p => ({ k:'say', p });
const who = (st, T, tl) => { const q = R.ask(st, T, tl); return q ? q.what + ':' + q.seats.join(',') : null; };

console.log('\nThe turn and the seats');
test('[rulebook:4-influence-phase] 1, 2 and 3 transfers on the game\'s first three turns, then 4', () => eq([1,2,3,4,5,40].map(R.transfers), [1,2,3,4,4,4]));
test('[rulebook:turn-sequence] the prey is the next live seat, the predator the one before', () => {
  eq([R.preyOf(T5,1), R.predatorOf(T5,1)], [2,5]); eq([R.preyOf(T5,5), R.predatorOf(T5,5)], [1,4]);
  const T = { live:[1,3,5], name:T5.name }; eq([R.preyOf(T,1), R.predatorOf(T,1)], [3,5]); eq([R.preyOf(T2,1), R.predatorOf(T2,1)], [2,2]);
});
test('[rulebook:who-may-attempt-to-block] undirected: the prey first, then the predator; directed: only the targets, clockwise', () => {
  eq(R.blockOrder(T5, 1, null), [2,5]); eq(R.blockOrder(T5, 3, null), [4,2]); eq(R.blockOrder(T5, 4, [2,5]), [5,2], 'clockwise from David: Erik, then Bob'); eq(R.blockOrder(T2, 1, null), [2]);
});
test('[rulebook:advanced-rules-sequencing] the impulse: the acting Methuselah, the defenders, then everybody else clockwise', () => {
  eq(R.impulse(T5, 1, [2]), [1,2,3,4,5]); eq(R.impulse(T5, 1, null), [1,2,5,3,4]); eq(R.impulse(T5, 3, [1]), [3,1,4,5,2]);
});

console.log('\nMinions');
test('[rulebook:3-minion-phase] only ready unlocked minions act; a vampire with no blood hunts before anything else happens', () => {
  const nana = { vampire:true, blood:3, zone:'ready' }, starved = { vampire:true, blood:0, zone:'ready' }, locked = { vampire:true, blood:0, zone:'ready', locked:true }, torpid = { vampire:true, blood:0, zone:'torpor' }, ally = { vampire:false, blood:0, zone:'ready' }, fresh = { vampire:false, blood:1, zone:'ready', fresh:true };
  const p = R.minionPhase([nana, starved, locked, torpid, ally, fresh]);
  eq(p.may.length, 3); eq(p.must, [starved]); eq(p.free, [], 'nobody takes another action while a hunt is owed');
  eq(R.minionPhase([nana, locked]).free, [nana], 'a locked vampire with no blood owes nothing');
});
test('[rulebook:advanced-rules-become-anarch] 2 blood, or 1 with another ready Anarch', () => eq([R.anarchCost(0), R.anarchCost(2)], [2,1]));

console.log('\nThe action table');
test('directedness and default stealth of every default action', () => {
  const A = R.ACTS, want = { bleed:[true,0], hunt:[false,1], equip:[false,1], employ:[false,1], recruit:[false,1], political:[false,1], leave:[false,1], rescue:[false,1], rescueO:[true,0], diab:[false,1], diabO:[true,0], anarch:[false,1] };
  Object.keys(want).forEach(k => eq([A[k].dir, A[k].st], want[k], k));
  eq([A.leave.blood, A.rescue.blood, A.rescueO.blood, A.diabO.blood], [2,2,2,undefined], '[rulebook:default-cost-in-leave-torpor-see-torpor] [rulebook:default-cost-in-rescue-a-vampire-from-torpor]');
});

console.log('\nStealth and intercept');
test('[rulebook:stealth-and-intercept] a block succeeds when the intercept is equal to or greater than the stealth, below zero too', () => eq([R.blocks(0,0), R.blocks(1,0), R.blocks(1,1), R.blocks(1,-1), R.blocks(-1,-1)], [true,false,true,false,true]));
test('[advanced:3.2] only the side that needs it may add: the actor until its stealth is higher, the blocker until its intercept is equal', () => {
  eq(R.behind(0,0), { side:'a', need:1 }); eq(R.behind(1,0), { side:'b', need:1 }); eq(R.behind(3,1), { side:'b', need:2 }); eq(R.behind(1,3), { side:'a', need:3 });
});

console.log('\nDamage');
test('[rulebook:5-damage-resolution-in-combat] normal damage is mended with blood; what is left over wounds', () => {
  eq(R.damage(2,0,5,0), { net:2, burn:2, left:3, wounded:false, burned:false }); eq(R.damage(3,0,3,0), { net:3, burn:3, left:0, wounded:false, burned:false }, 'the last blood mends the last point'); eq(R.damage(3,1,1,0), { net:2, burn:1, left:0, wounded:true, burned:false });
});
test('[rulebook:aggravated-damage] the rulebook\'s examples: Nassir, Tamoszius and Ryan', () => {
  eq(R.damage(0,0,1,1), { net:1, burn:0, left:1, wounded:true, burned:false }, 'Nassir: 1 blood, 1 aggravated -> torpor with his blood');
  eq(R.damage(0,0,2,3), { net:3, burn:2, left:0, wounded:true, burned:false }, 'Tamoszius: 2 blood, 3 aggravated -> torpor with none');
  eq(R.damage(2,0,1,1), { net:3, burn:1, left:0, wounded:true, burned:true }, 'Ryan: 1 blood, 2 normal and 1 aggravated -> burned');
});
test('[rulebook:advanced-rules-aggravated-damage] an ally burns 1 life for each point, aggravated or not, and is burned with none left', () => {
  eq(R.damage(1,0,3,1,true), { net:2, burn:2, left:1, wounded:false, burned:false }); eq(R.damage(0,0,1,2,true), { net:2, burn:1, left:0, wounded:false, burned:true }); eq(R.damage(0,0,0,0,true).burned, false, 'an ally that takes nothing is not burned');
});

console.log('\nVotes');
test('[rulebook:titled-vampires] [rulebook:sabbat] [rulebook:laibon] what each title is worth', () => {
  eq(['Primogen','Prince','Baron','Justicar','Inner Circle','Bishop','Archbishop','Cardinal','Regent','Magaji','Kholo','1 Vote','2 Votes','Priscus','',null].map(R.titleVotes), [1,2,2,3,4,1,2,3,4,2,2,1,2,0,0,0]);
  ok(R.isPriscus('Priscus') && !R.isPriscus('Prince'));
});
test('[rulebook:the-prisci-block] the prisci cast 3 votes together, or none when their ballots are tied', () => { eq(R.prisciBlock(2,1), { for:3, against:0 }); eq(R.prisciBlock(1,2), { for:0, against:3 }); eq(R.prisciBlock(1,1), { for:0, against:0 }); });
test('[rulebook:3-resolve-the-referendum] more votes for than against passes; a tie fails', () => eq([R.passes(3,2), R.passes(2,2), R.passes(0,0), R.passes(1,4)], [true,false,false,false]));

console.log('\nWhat a minion is worth');
const nums = t => R.gives(t).map(g => (g.who ? g.who + ' ' : '') + (g.n > 0 ? '+' : '') + g.n + ' ' + g.what + (g.per ? ' per ' + g.per : '') + (g.set ? ' instead' : '') + (g.pol ? ' in politics' : '') + (g.ready ? ' while ready' : '')).join(' | ');
test('a number a text gives for good, with its sign, its subject and what it is counted by; the superior level replaces the lower number ("but") or adds to it ("an additional")', () => {
  eq(nums('Camarilla: +1 bleed. -1 strength.'), '+1 bleed | -1 strength'); eq(nums('The bearer gets +1 bleed and -1 stealth.'), 'The bearer +1 bleed | The bearer -1 stealth'); eq(nums('Nana has +1 stealth, +1 strength, and can burn 1 blood to unlock.'), 'Nana +1 stealth | Nana +1 strength'); eq(nums('Sabbat: Nana gets +1 stealth on each of her actions.'), 'Nana +1 stealth');
  eq(nums('This ally gets +1 strength for each life it has.'), 'This ally +1 strength per life'); eq(nums('The bearer gets +1 bleed for each counter on this card.'), 'The bearer +1 bleed per counter'); eq(nums('Nana gets 2 additional votes. Nana gets one additional vote during each political action.'), 'Nana +2 votes | Nana +1 votes in politics'); eq(nums('While Nana is ready, Ventrue you control get +1 bleed.'), 'Ventrue you control +1 bleed while ready');
  eq(nums('[pot] This vampire gets +1 strength.\n[POT] As above, but this vampire gets +2 strength.'), 'This vampire +1 strength | this vampire +2 strength instead'); eq(nums('[pot] This vampire gets +1 strength.\n[POT] As above, with an additional +1 strength.'), 'This vampire +1 strength | +1 strength'); eq(nums('Nana gets -1 bleed.\nNana does not suffer -1 bleed from her special text.'), '', 'taken back by the same card');
});
test('... and not one that hangs on a condition, a price or a moment', () => ['Nana gets +1 bleed when bleeding a Methuselah who controls a ready Toreador.', '+1 strength in combat with a Camarilla vampire.', 'If this vampire is Sabbat, he or she gets +1 bleed.', 'Once each action, Nana may burn 1 blood to get +1 stealth.', 'This vampire gets +1 strength this round.', '[obf] +1 stealth (limited).', 'During your unlock phase, Nana gets +1 bleed.', 'While Nana is unlocked, she gets +1 intercept.', '+1 stealth action.', 'Nana gets +1 intercept against directed actions.'].forEach(t => eq(nums(t), '', t)));
test('whom a gift to a group reaches: a clan, a sect, a title, a kind of minion, on its own Methuselah\'s side or on every side -- a group in other words reaches nobody', () => {
  const v = { zone:'ready', vampire:true, clans:['Ventrue'], sect:'Camarilla', title:'Prince' }, g = { zone:'torpor', vampire:true, clans:['Gangrel antitribu'], sect:'Sabbat', title:'' }, a = { zone:'ready', vampire:false, clans:[], sect:null, title:'' }, of = (w, mine) => [v, g, a].map(m => R.oneOf(w, m, mine) ? 1 : 0).join('');
  eq(of('Ventrue you control', true), '100'); eq(of('Ventrue you control', false), '000'); eq(of('Gangrel antitribu', false), '010'); eq(of('Gangrel', false), '000', 'another clan'); eq(of('Brujah and Ventrue', false), '100'); eq(of('Sabbat vampires', false), '010'); eq(of('Princes you control', true), '100'); eq(of('Each titled vampire', false), '100'); eq(of('Ready vampires', false), '100'); eq(of('Your minions', true), '111'); eq(of('Allies you control', true), '001'); eq(of('Old friends you control', true), '000');
});
test('titles: the one a card stands for, the one a "[MERGED]" line begins with, and the sect each belongs to [rulebook:6-vampire-sects] [rulebook:titled-vampires] [advanced:5.8.1]', () => {
  eq(R.titleGiven('Title.\nPut this card on this vampire to represent the unique Camarilla title of Prince of Testville. This could lead to a contested title.'), 'Prince'); eq(R.titleGiven('Put this card on a Sabbat vampire to represent the title of cardinal.'), 'cardinal'); eq(R.titleVotes(R.titleGiven('Put this card on this vampire to represent the title of warden (worth 2 votes).')), 2); eq(R.titleVotes(R.titleGiven('Put this card on a vampire you control to represent a unique Independent title worth 2 votes.')), 2); eq(R.titleGiven('Requires a ready titled vampire. The title of prince is contested.'), '');
  eq(['[MERGED] Archbishop of Testville: +1 bleed.', '[MERGED] Camarilla Brujah Justicar.', '[MERGED] 3 votes (titled): Nana can unlock.', '[MERGED] Sabbat regent: +2 bleed.', '[MERGED] Nana gets +1 bleed against a prince.', '[MERGED] +1 stealth.', ''].map(R.titleHead), ['Archbishop', 'Justicar', '3 votes', 'regent', '', '', '']); eq(['Prince', 'archbishop', 'Priscus', 'Baron', 'Magaji', 'Imperator', '2 votes', ''].map(R.titleSect), ['Camarilla', 'Sabbat', 'Sabbat', 'Anarch', 'Laibon', 'Camarilla', null, null]); eq(R.titleVotes('Imperator'), 3);
});
test('the Disciplines a text gives for good, a level at a time, and flight with them [rulebook:flight]', () => {
  const l = t => R.learns(t).join(); eq(l('This vampire gets +1 level of Potence [pot] and +1 capacity.'), 'pot'); eq(l('This vampire gains one level of Auspex [aus] and Blood Sorcery [tha].'), 'aus,tha'); eq(l('The bearer has superior Presence [PRE].'), 'PRE'); eq(l('This vampire may play cards that require Umbra [umb] (not a Discipline).'), 'umb'); eq(l('Nana has flight [FLIGHT], gets 1 optional press each combat, and may strike: dodge.'), 'FLIGHT'); eq(l('Gargoyle slave: flight [FLIGHT], +1 strength.'), 'FLIGHT');
  ['This vampire gets superior Auspex [AUS] until the end of the turn.', 'While the bearer has Potence [pot], he or she has superior Potence [POT].', 'Once each combat, this vampire may burn 1 blood to gain flight [FLIGHT] for the remainder of the round.', 'Not usable if the acting minion has flight [FLIGHT].', 'This vampire gets flight [FLIGHT] this round.', '[aus] +1 intercept.'].forEach(t => eq(l(t), '', t));
});
test('what a text does to the capacity, to the hand size and to what its minion may do at all [rulebook:blood-capacity] [advanced:6.8.1]', () => {
  const c = t => R.capacity(t).map(x => x.n + (x.clan ? ' ' + x.clan : '')).join(), h = t => R.handSize(t).map(x => x.who + ' ' + x.n + (x.per ? ' per ' + x.per : '') + (x.ready ? ' while ready' : '')).join(), b = t => Object.keys(R.barred(t)).join();
  eq(c('Sabbat: Nana\'s capacity is increased by 4 while she is controlled.'), '4'); eq(c('This vampire gets +1 level of Potence [pot] and +1 capacity.'), '1'); eq(c('If the prince is Ventrue, his or her capacity increases by 1.'), '1 Ventrue'); eq(c('This vampire\'s capacity is reduced by 1. (A vampire\'s capacity cannot go below 1.)'), '-1'); eq(c('Put this card on a vampire with capacity 4 or less.'), '');
  eq(h('Unique location.\n+1 hand size.'), 'me 1'); eq(h('Your prey gets -1 hand size.'), 'prey -1'); eq(h('While Nana is ready, your hand size is one card larger.'), 'me 1 while ready'); eq(h('You get +1 hand size for each counter on this card.'), 'me 1 per counter'); eq(h('Each Methuselah gets +1 hand size.'), 'all 1'); eq(h('While Nana is acting, you get +1 hand size.'), ''); eq(h('Burn this card to get +2 hand size until the end of the turn.'), '');
  eq(b('The vampire with this card cannot act or block.'), 'act'); eq(b('This ally cannot take actions.'), 'act'); eq(b('Camarilla: Nana cannot hunt as normal.'), 'hunt'); eq(b('Nana cannot cast votes or ballots.'), 'vote'); eq(b('If Nana has no blood, she cannot act.'), ''); eq(b('Nana cannot act this turn, unless you burn 1 pool.'), '');
});

console.log('\nOusting');
test('[rulebook:exception-in-ending-the-game] the rulebook\'s table: Justine, Lisa, Richard, Scott and Steve', () => {
  const N = { 1:'Justine', 2:'Lisa', 3:'Richard', 4:'Scott', 5:'Steve' }, vp = { 1:0, 2:0, 3:0, 4:0, 5:0 }, pool = { 1:0, 2:0, 3:0, 4:0, 5:0 }; let live = [1,2,3,4,5];
  [5,4,2,3].forEach(s => { const o = R.oust({ live, name:N }, [s]); o.pay.forEach(p => { vp[p.seat] += p.vp; pool[p.seat] += p.pool; }); live = o.left; });
  eq(vp, { 1:3, 2:0, 3:1, 4:1, 5:0 }, 'Justine 3, Richard 1, Scott 1, Lisa 0, Steve 0'); eq(pool, { 1:12, 2:0, 3:6, 4:6, 5:0 }); eq(live, [1]);
});
test('[rulebook:exception-in-ending-the-game] ousted together with your prey: the victory point, but no pool', () => {
  const o = R.oust(T5, [1,2]); eq(o.pay, [{ seat:5, vp:1, pool:6, prey:1 }, { seat:1, vp:1, pool:0, prey:2 }]); eq(o.left, [3,4,5]);
});

console.log('\nCard text');
test('modes(): one mode per level, "As above" carries the level before it', () => {
  const m = R.modes('[obf] +1 stealth. Lost in Crowds and cards named <Into Thin Air> cannot both be played during the same action.\n[OBF] As above, but for +2 stealth.');
  eq(m.map(x => [x.at, x.st]), [[['obf'],1],[['OBF'],2]]);
  const g = R.modes('[dom] \u24b9 Bleed with +2 bleed.\n[DOM] +1 stealth action. Add 3 blood to a younger vampire in your uncontrolled region.');
  eq([g[0].bl, g[0].dir, g[0].isBleed, g[1].ast, g[1].st, g[1].dir], [2,true,true,1,undefined,undefined], 'the action\'s own stealth is not a modifier');
  const b = R.modes('Only usable if a minion is bleeding you, after blocks are declined.\n[dom] Lock this reacting vampire. Change the target of the bleed to another Methuselah other than the acting minion\'s controller (that Methuselah can attempt to block).\n[DOM] As above, but do not lock this vampire.');
  eq(b.map(x => x.bounce), [true,true]);
  eq(R.modes('[thn] +1 stealth, and put this card on this vampire.\n[THN] As [thn] above, but for +2 stealth this action.').map(x => x.st), [1,2]);
  ok(R.modes('[aus][nec] +1 bleed (limited).\n[AUS][NEC] +1 bleed for every 10 cards in the ash heap of the target Methuselah (limited).')[1].ask, 'an amount that depends on the table is asked for');
});
test('canUse(): the superior level includes the inferior one; "[aus] or [cel]" takes either', () => {
  const two = { at:['pre','PRO'] }, any = { at:['aus','cel'], any:true };
  eq([R.canUse({ at:['obf'] }, ['OBF']), R.canUse({ at:['OBF'] }, ['obf']), R.canUse(two, ['PRE','PRO']), R.canUse(two, ['PRE','pro']), R.canUse(any, ['cel']), R.canUse({ at:[] }, [])], [true,false,true,false,true,true]);
});
test('strike(): the printed strikes', () => {
  eq(R.strike('Strike: 2R damage, with 1 optional maneuver each combat.'), { n:2, ranged:true, agg:false, man:true }); eq(R.strike('Strike: 1R aggravated damage.'), { n:1, ranged:true, agg:true });
  eq(R.strike('Strike: dodge, with an optional press.'), { dodge:true }); eq(R.strike('Strike: combat ends.'), { ends:true }); eq(R.strike('Strike, ranged: steal 2 blood or life (becoming blood).'), { steal:2, ranged:true });
  eq(R.strike('Strike: hand strike at +2 damage.'), { base:'strength', n:2, hand:true, agg:false }); eq(R.strike('Strike: strength+1 damage.'), { base:'strength', n:1, ranged:false, agg:false }); eq(R.strike('Unique.'), null);
});
test('noReplace(): when a card waits to be replaced [rulebook:drawing-cards]', () => { eq(R.noReplace('Only usable by a locked vampire. Do not replace until your next unlock phase.'), 'until your next unlock phase'); eq(R.noReplace('+1 stealth.'), null); });

console.log('\nWhat a level prints, and what a combat card does');
const facts1 = (t, k) => R.modes(t).map(m => k.reduce((o,x) => (m[x] !== undefined && (o[x] = m[x]), o), {}));   // of every level only the facts named
test('v2.6.195 s3: damage of which only the non-aggravated kind is prevented: the aggravated points come through [advanced:4.5.2]', () => {
  eq(R.damage(3,0,5,0,false,2), { net:1, burn:1, left:4, wounded:false, burned:false }, '2 of 3 normal points'); eq(R.damage(0,0,3,2,false,2), R.damage(0,0,3,2), 'two aggravated points are not touched by it');
  eq(R.damage(1,0,3,2,false,3), R.damage(0,0,3,2), 'what is left over after the normal point does not reach them'); eq(R.damage(1,1,3,2,false,1), R.damage(0,0,3,1), 'the other kind of prevention does'); eq(R.damage(2,0,3,1,true,1).net, 2, 'an ally: 1 of 2 normal, and the aggravated one');
});
test('v2.6.195 s3: every level has its number, printed twice or not; a reflex cancels another card and does nothing of what its level says [rulebook:advanced-rules-reflex-cards]', () => {
  const m = R.modes('Only usable before range is determined.\n[abo] [REFLEX] Cancel a frenzy card played on this vampire.\n[abo] This vampire gets +1 strength this round.\n[ABO] As above, but for +2 strength.');
  eq(m.map(x => x.i), [0,1,2]); eq(m.map(x => !!x.reflex), [true,false,false]); eq(m.map(x => x.before || null), [null,'range','range']); eq(m[0].fist, undefined); eq(m[2].fist, [{ till:'round', str:2 }], '"As above" builds on the level, not on the reflex');
  eq(facts1('[tha] [REFLEX] As [tha] above.\n[tha] +1 intercept.', ['reflex','ic']), [{ reflex:true }, { ic:1 }]); eq(R.usable('[tha] [REFLEX] Cancel a card.\n[ACTION] [tha] \u24b9 Bleed.\n[REACTION] [THA] +1 intercept.', 'reaction').map(x => x.i), [0,2], 'a reflex belongs to every part of the card, and the others keep their numbers');
});
test('v2.6.195 s3: "As above" after a sign, a colon or its own condition is the same line, and "As [mel] above" is the level it names', () => {
  eq(facts1('[mel] \u24b9 Bleed with +1 bleed.\n[MEL] \u24b9 As above, but with +2 bleed.', ['isBleed','dir','bl']), [{ isBleed:true, dir:true, bl:1 }, { isBleed:true, dir:true, bl:2 }]);
  eq(facts1('[mel] +1 intercept.\n[dom] Reduce a bleed against you by 1.\n[MEL]: As [mel] above, and this vampire wakes.', ['ic','red','wake']), [{ ic:1 }, { red:1 }, { ic:1, wake:true }]);
  eq(facts1('[cel] Only usable during a bleed against you. Reduce the bleed by 2.\n[CEL] Only usable during a bleed against you. As above, and +1 intercept.', ['red','ic']), [{ red:2 }, { red:2, ic:1 }]);
});
test('v2.6.195 s3: "[1 CONVICTION]" is what an effect costs, not a level; and an imbued gets a power as a +1 stealth action, whatever its lines do later [rulebook:3-power]', () => {
  const t = 'Put this power on this imbued.\n[1 CONVICTION] +1 stealth.\n[2 CONVICTION] Strike: 3R damage.'; eq(R.modes(t).length, 1); eq(R.modes(t, ['Power']), [{ at:[], ast:1 }]); eq(R.usable(t, 'action', ['Power']).map(m => m.ast), [1]);
});
test('v2.6.195 s3: what stands above the levels counts for every one of them: the bleed and its number, and the strike they change', () => {
  eq(facts1('\u24b9 Bleed with +1 bleed.\n[pot] If the bleed is successful, burn a location.\n[POT] As above, but with +2 bleed.', ['isBleed','bl','dir']), [{ isBleed:true, bl:1, dir:true }, { isBleed:true, bl:2, dir:true }]);
  eq(R.modes('Strike: hand strike at +1 damage.\n[pot] This strike is done with first strike.\n[POT] As above, but at +3 damage.').map(m => m.strike && m.strike.n), [1,3]);
  eq(facts1('Bleed actions cost the attached minion 1 additional blood.', ['isBleed']), [{}], 'a card that speaks of bleed actions is no bleed');
});
test('v2.6.195 s3: the stealth of an action is what its own sentence says; what hangs on an "If", what the actor gets and what others may do later are not it [rulebook:default-stealth-in-action-card-or-card-in-play]', () => {
  const ast = t => R.modes(t).map(m => m.ast === undefined ? null : m.ast);
  eq(ast('\u24b9 Bleed at +1 stealth.'), [1]); eq(ast('Put this card in play. This action is at +2 stealth.'), [2]); eq(ast('\u24b9 Bleed. If this vampire is Lasombra, this is a +1 stealth action.'), [null]); eq(ast('Gain 2 pool. This action is at +1 stealth if it is undirected.'), [null]);
  eq(ast('+1 stealth action.\n[myt] Gain 1 pool.\n[MYT] As [myt] above, with an additional +1 stealth.'), [1,2]); eq(R.modes('[obf] Your minions get +1 stealth this turn.\n[OBF] As above, but playing this card is a +1 stealth action.').map(m => m.ast === undefined ? null : m.ast), [null,1]);
});
test('v2.6.195 s3: a number that a later use of the card gives is not given as it is played', () => {
  eq(facts1('[obf] Put this card on this vampire. This vampire can burn this card to get +1 stealth.\n[OBF] +2 stealth, and put this card on this vampire. This vampire can burn this card to get +1 stealth.', ['st']), [{}, { st:2 }]);
  eq(facts1('Choose a Methuselah. This vampire gets +1 bleed when bleeding that Methuselah.', ['bl']), [{}]); eq(facts1('+1 bleed. +2 bleed if the target Methuselah has 9 or fewer pool.', ['low']), [{ low:9 }]); eq(facts1('Reduce a bleed against you by 1 for each vampire you control.', ['ask']), [{ ask:true }], 'counted by the player');
});
test('v2.6.195 s3: what a level is: a hunt, a referendum, a diablerie; no combat after a block, no more than so much from a bleed, and what it costs beside the price of the card [advanced:3.7.2.2]', () => {
  eq(facts1('+1 stealth hunt action.', ['hunt','ast']), [{ hunt:true, ast:1 }]); eq(facts1('\u24b9 Hunt from a ready vampire.', ['hunt']), [{ hunt:true }]); eq(facts1('Lock a vampire. That vampire cannot hunt.', ['hunt']), [{}]);
  eq(facts1('+1 stealth political action. Choose a vampire.', ['political','ast']), [{ political:true, ast:1 }]); eq(facts1('\u24b9 Diablerize a vampire in torpor.', ['diablerie','dir']), [{ diablerie:true, dir:true }]);
  eq(facts1('\u24b9 Bleed with +3 bleed. If this action is blocked, there is no combat. If more than 2 pool is bled with this action, ignore the excess.', ['noFight','most']), [{ noFight:true, most:2 }]);
  eq(facts1('[for] Prevent 1 damage.\n[FOR] Burn 1 blood to prevent 3 damage.\n[POT] This vampire burns X blood to get X additional strikes.', ['burn']), [{}, { burn:1 }, { burn:'X' }]); eq(facts1('More than one Discipline can be used to play this card.\n[obf] +1 stealth.\n[pre] +1 bleed.', ['multi']), [{ multi:true }, { multi:true }]);
});
test('v2.6.195 s3: what a level prevents: how much, of which kind of damage, all of it, or one more than what was paid for [rulebook:5-damage-resolution-in-combat]', () => {
  const p = t => facts1(t, ['prevent','soft','hard','plusX']);
  eq(p('[for] Prevent up to 2 non-aggravated damage.\n[FOR] Prevent 2 damage.'), [{ prevent:2, soft:true }, { prevent:2 }]); eq(p('[for] Prevent 1 non-aggravated damage.\n[FOR] As above, but prevent 3 damage.'), [{ prevent:1, soft:true }, { prevent:3 }], 'the higher level says "damage", so it is every kind');
  eq(p('Burn 1 blood to prevent all damage from the opposing minion\'s strikes this round.'), [{ prevent:99 }]); eq(p('Burn 2 blood to prevent all aggravated damage.'), [{ prevent:99, hard:true }]); eq(p('Prevent X+1 damage.'), [{ prevent:1, plusX:true }]); eq(p('Prevent one damage.'), [{ prevent:1 }]); eq(facts1('Prevent half the damage (round up) done by the opponent\'s strike.', ['prevent','ask']), [{ ask:true }], 'a number the client cannot know is the player\'s to set');
});
test('v2.6.195 s3: the moment of a combat card, in the words of older and newer cards: before the range, before the strikes, not in the first round, at the end of a round, when the combat would end [rulebook:7-end-of-round-in-combat]', () => {
  const w = t => facts1(t, ['before','r2','end','again']);
  eq(w('Play before range is chosen. This vampire gets +1 strength this round.'), [{ before:'range' }]); eq(w('Only usable at close range before strikes are chosen. Grapple.'), [{ before:'strikes' }]); eq(w('Before range is determined, put this card in play.'), [{ before:'range' }]);
  eq(w('[pro] Only usable before range is determined. Maneuver.\n[PRO] As above, but usable any time during combat.').map(x => x.before), ['range',null], '"but usable any time" lifts it');
  eq(w('Not usable on the first round. Strike: 2 damage.'), [{ r2:true }]); eq(w('Only usable at the end of a round. Gain 1 blood.'), [{ end:'round' }]); eq(w('Only usable at close range at the end of a round of combat. Gain 1 blood.'), [{ end:'round' }]); eq(w('Only usable when combat is about to end. Unlock this vampire, and start a new round of combat.'), [{ end:'combat', again:true }]);
});
test('v2.6.195 s3: additional strikes: as many as the level gives, "Additional strike" is one, X is as many as were paid for, and what the other minion gets is not yours [rulebook:advanced-rules-additional-strikes]', () => {
  const x = t => facts1(t, ['extra','extraX']);
  eq(x('[cel] This vampire gets 1 additional strike this round (limited).\n[CEL] As above, but this vampire gets two additional strikes.'), [{ extra:1 }, { extra:2 }]); eq(x('Additional strike (limited), only usable to dodge.'), [{ extra:1 }]); eq(x('This vampire gets X additional strikes this round.'), [{ extraX:true }]); eq(x('The opposing minion cannot use any additional strikes.'), [{}]);
});
test('v2.6.195 s3: what a card gives the hands of its own minion, and for how long: a strength of N takes the place of the printed one, +N strength and +N damage come on top [advanced:4.4.1], and hands can be aggravated', () => {
  const h = t => R.modes(t).map(m => m.fist || null);
  eq(h('[pot] This vampire gets +1 strength this round.\n[POT] For the remainder of combat, this vampire has a strength of 3.'), [[{ till:'round', str:1 }], [{ till:'combat', set:3 }]]);
  eq(h('[ani] For this round, this minion\'s hand strikes inflict +2 damage, aggravated.\n[ANI] As above, but for the remainder of combat.'), [[{ till:'round', hit:2 }, { till:'round', agg:true }], [{ till:'combat', hit:2 }, { till:'combat', agg:true }]]);
  eq(h('Damage from this vampire\'s hand strikes is aggravated this round.'), [[{ till:'round', agg:true }]]); eq(h('The opposing minion gets +1 strength this round.'), [null], 'not the other one\'s'); eq(h('For each location you control, this vampire gets +1 strength this round.'), [null], 'and not what must be counted first');
});
test('v2.6.195 s3: a strike in all its words: its own maneuver and where that goes, a cap, a number only the table knows, another one at long range, one that does no damage [rulebook:choose-strike]', () => {
  eq(R.strike('Strike: 1R damage, with an optional maneuver, only usable to get to long range.').man, 'long'); eq(R.strike('Strike: strength ranged damage, with an optional maneuver.'), { base:'strength', n:0, ranged:true, agg:false, man:true });
  eq(R.strike('Strike: strength+2 damage. If more than 3 damage is inflicted with this strike, ignore the excess.').max, 3); eq(R.strike('Strike: X damage, where X is the number of cards in your hand.'), { n:0, ask:true, ranged:false }); eq(R.strike('Strike: 2 damage if at close range or 1R damage if at long range.'), { n:2, ranged:false, agg:false, far:1 });
  eq(R.strike('Strike: burn a weapon on the opposing minion.'), { n:0, other:true, ranged:false }); eq(R.strike('Burn 1 blood to strike: combat ends.'), { ends:true }); eq(R.strike('Strike: 3 unpreventable damage.').n, 3); eq(R.strike('Strike: hand strike. This strike is at +1 damage.').n, 1);
  eq(R.modes('[tha] Strike: 1R damage.\n[THA] As above, but for 3R damage.\n[NEC] As above, but the damage is aggravated.').map(m => [m.strike.n, m.strike.agg]), [[1,false],[3,false],[3,true]]); eq(R.modes('[pot] Strike: hand strike at +1 damage.\n[POT] As above, but at +2 damage.').map(m => m.strike.n), [1,2]);
});
test('v2.6.195 s3: the strikes of a card in play: a weapon in newer and older words, an ally that strikes by itself, and their limits: the range, not in the first round, once each combat [rulebook:choose-strike]', () => {
  const a = (t, w) => R.arms(t, w);
  eq(a('Weapon. Strength+1 damage each strike.', true), [{ base:'strength', n:1, ranged:false, agg:false }]); eq(a('Weapon, gun. Strike: 2R damage, with 1 optional maneuver each combat. Only usable at long range.', true), [{ n:2, ranged:true, agg:false, man:true, rng:'long' }]);
  eq(a('Ghoul with 2 life. 1 strength, 0 bleed. This ally can strike: 1R damage.', false), [{ n:1, ranged:true, agg:false }]); eq(a('Once per combat, this vampire can strike: dodge.', false), [{ dodge:true, once:'combat' }]); eq(a('Weapon. 4R damage each strike; only usable after the first round of combat; only usable at long range.', true), [{ n:4, ranged:true, agg:false, rng:'long', r2:true }]);
  eq([a('An opposing vampire can strike: combat ends.', false), a('If this vampire is locked, they can strike: dodge.', false), a('+1 stealth.', false)], [[],[],[]], 'what others can do, what hangs on a condition, and no strike at all');
  eq([R.claws('Independent: Damage from Nana\'s hand strikes is aggravated.'), R.claws('Damage from this ally\'s hand strikes is aggravated.\n+1 bleed.'), R.claws('Damage from this vampire\'s hand strikes is aggravated this round.'), R.claws('')], [true,true,false,false]);
});
test('v2.6.195 s3: a card of two types without marks: a level that says by its own words which of them it is, is played as that one only [advanced:1.3.2]', () => {
  const t = '[dem] +1 bleed.\n[DEM] As above, but for +2 bleed.\n[obf] Strike: dodge.'; eq(R.modes(t).map(m => m.part || null), ['modifier','modifier','combat']); eq([R.usable(t, 'modifier').map(m => m.i), R.usable(t, 'combat').map(m => m.i)], [[0,1],[2]]);
  eq(R.modes('[obf] +1 stealth.\n[OBF] +2 stealth.').map(m => m.part || null), [null,null], 'levels of one and the same part need no mark'); eq(R.modes('[COMBAT] [pot] Strike: dodge.\n[ACTION] [POT] \u24b9 Bleed.').map(m => m.part || null), [null,null], 'marks are what counts where the card prints them');
});
test('v2.6.195 s3: after the action, waking, unlocking and locking, in the words cards use', () => {
  const f = t => facts1(t, ['after','unlock','lock','wake'])[0];
  eq([f('Only usable after action resolution. Gain 1 blood.'), f('Only usable after resolution of an action blocked by this vampire. Gain 1 blood.'), f('Play after resolving an unsuccessful action. Draw a card.')], [{ after:'any' }, { after:'blocked' }, { after:'blocked' }]);
  eq([f('This vampire unlocks and attempts to block.'), f('Unlock this acting vampire.'), f('Choose a vampire. The chosen vampire unlocks.')], [{ unlock:true }, { unlock:true }, {}]); eq([f('This vampire wakes.'), f('Choose an ally. The chosen ally wakes.')], [{ wake:true }, {}]);
  eq(facts1('[pre] Lock this reacting vampire. +1 intercept.\n[PRE] As above, but do not lock this vampire.', ['lock']), [{ lock:true }, {}]); eq([f('Lock this vampire before or after the action.'), f('Lock this Baali. Burn a location.')], [{}, { lock:true }]);
});

console.log('\nThe course of an action [rulebook:summary-of-the-course-of-an-action]');
test('a bleed nobody blocks: the prey is asked, then the actor has the word, then the prey may still react, then it lands', () => {
  let st = play(T5, [[1,'Nana bleeds for 2.']]);
  eq([st.act.kind, st.act.dir, st.act.tg, st.act.order, st.act.st], ['bleed', true, [2], [2], 0]); eq(who(st,T5), 'block:2');
  st = play(T5, [[2, say('No block')]], st); eq(who(st,T5), 'word:1');
  st = play(T5, [[1,'Nana adds +2 bleed (= 4).'],[1, say('It resolves')]], st); eq([st.act.amt, who(st,T5)], [4,'react:2']);
  st = play(T5, [[2,'Bela reduces the bleed by 1.'],[2, say('No reaction')]], st); eq([st.act.step, st.act.out, st.act.amt], ['over','success',3]); eq(R.ask(st,T5), null);
});
test('"No reaction" to the announcement declines the block and every reaction: the actor\'s word lands it', () => { const st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('No reaction')],[1, say('It resolves')]]); eq([st.act.step, st.act.out], ['over','success']); });
test('a bot asks for reactions itself, so its word lands the bleed', () => { const T = Object.assign({}, T5, { bot:{ 1:true } }); eq(play(T, [[1,'Nana bleeds for 1.'],[2, say('No block')],[1, say('It resolves')]]).act.out, 'success'); });
test('[rulebook:3-resolve-the-action] a bleed reduced to 0: nobody blocked the action, so it is successful and is paid for; the bleed is not [rulebook:effect]', () => { const st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('No block')],[1, say('It resolves')],[2,'Bela reduces the bleed by 2.'],[2, say('Pass')]]); eq([st.act.amt, st.act.out, st.act.why], [0,'success','zero']); });
test('[rulebook:who-may-attempt-to-block] an undirected action: prey, then predator; a decline is final', () => {
  let st = play(T5, [[1,'Nana hunts.']]); eq([st.act.dir, st.act.st, st.act.order, who(st,T5)], [false,1,[2,5],'block:2']);
  st = play(T5, [[2, say('No block')]], st); eq(who(st,T5), 'block:5'); st = play(T5, [[5, say('Pass')]], st); eq(who(st,T5), 'word:1');
  st = play(T5, [[1, say('It resolves')]], st); eq(st.act.out, 'success');
  st = play(T5, [[1,'Nana hunts.'],[3, say('Pass')]]); eq(who(st,T5), 'block:2', 'a Methuselah who may not block changes nothing');
  st = play(T5, [[1,'Nana hunts.'],[5, say('No block')],[2, say('No block')]]); eq(who(st,T5), 'word:1', 'the predator may say so early');
});
test('an attempt: the side that is behind speaks; a failed block leaves the same Methuselah the next try', () => {
  let st = play(T5, [[1,'Nana bleeds for 1.'],[2,'Bela blocks.'],[2, say('Block!')]]);
  eq([st.act.step, st.act.att.name, st.act.att.by], ['attempt','Bela',2]);
  eq(who(st, T5, { mode:'block', a:0, b:0 }), 'stealth:1'); eq(who(st, T5, { mode:'block', a:1, b:0 }), 'intercept:2'); eq(R.ask(st, T5, { mode:'block', a:3, b:1 }).need, 2);
  st = play(T5, [[2,'Block: Stealth 1 vs Intercept 0 \u2014 block fails.']], st); eq([st.act.tries, who(st,T5)], [1,'block:2']); eq(st.act.failed, [{ by:2, name:'Bela', cid:null }]);
  st = play(T5, [[2, say('No block')]], st); eq(who(st,T5), 'word:1');
});
test('the shout before the line, and the line before the shout, are one attempt', () => {
  let st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('Block!')]]); eq(st.act.att, { by:2, name:null, cid:null }); st = play(T5, [[2,'Bela attempts to block.']], st); eq(st.act.att.name, 'Bela');
  st = play(T5, [[5,'Zed blocks.']], st); eq(st.act.att.name, 'Bela', 'one attempt at a time');
});
test('a block that succeeds leads to combat; the action is over with it, and it did not succeed', () => {
  let st = play(T5, [[1,'Nana hunts.'],[2,'Bela attempts to block.'],[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.']]);
  eq([st.act.step, st.act.fight.a.name, st.act.fight.b.name, st.act.fight.b.seat, st.act.fight.via], ['fight','Nana','Bela',2,'block']); eq(who(st,T5), 'fight:1,2');
  st = play(T5, [[2,'Combat: 1 vs 1 damage dealt.']], st); eq([st.act.step, st.act.out], ['over','blocked']);
});
test('[rulebook:effect-in-leave-torpor-see-torpor] a blocked "leave torpor" leads to no combat', () => { const st = play(T5, [[1,'Nana attempts to leave torpor.'],[2,'Bela blocks.'],[2,'Block: Stealth 1 vs Intercept 2 \u2014 block succeeds.']]); eq([st.act.step, st.act.out, st.act.blocker.name], ['over','blocked','Bela']); });
test('a bounce: the new target may block, the declines of the old one no longer count, and the bleed keeps its size', () => {
  let st = play(T5, [[1,'Nana bleeds for 3.'],[2, say('No block')],[1, say('It resolves')],[2,'Bob bounces the bleed to Clara.'],[2,"Nana bleeds for 3. Target: Clara's pool."]]);
  eq([st.act.by, st.act.tg, st.act.amt, st.act.bounced, who(st,T5)], [1,[3],3,1,'block:3']);
  st = play(T5, [[3, say('No reaction')],[1, say('It resolves')]], st); eq([st.act.out, st.act.tg], ['success',[3]]);
});
test('a bleed aimed at a named Methuselah, and a directed action whose target is a card', () => {
  eq(play(T5, [[1,"Nana bleeds for 1. Target: David's pool."]]).act.tg, [4]);
  const st = play(T5, [[1,"Nana takes an action to burn Clara's Smiling Jack, The Anarch."]]); eq([st.act.kind, st.act.dir, st.act.tg, st.act.obj, who(st,T5)], ['theft',true,[3],'Smiling Jack, The Anarch','block:3']);
  const r = play(T5, [[1,"Nana enters combat with Bob's Bela (Haven Uncovered)."],[2, say('No block')],[1, say('It resolves')]]); eq([r.act.step, r.act.fight.via, r.act.fight.b.name], ['fight','action','Bela']);
});
test('a directed card action whose target nobody named stays open to every Methuselah', () => { const st = play(T5, [[1,'Nana takes a card action.']]); eq([st.act.open, R.ask(st,T5).seats], [true,[2,3,4,5]]); });
test('Change of Target, Spying Mission and a cancelled block', () => {
  eq(play(T5, [[1,'Nana bleeds for 1.'],[2,'Bela blocks.'],[1,'Nana plays Change of Target \u2014 unlocks; the action ends unsuccessfully.']]).act.out, 'ended');
  eq(play(T5, [[1,'Nana bleeds for 1.'],[1,'Nana plays Spying Mission [OBF] \u2014 the bleed is unsuccessful and burns no pool.']]).act.amt, 0, 'the action succeeds, the bleed does not [LSJ 19980105]');
  eq(who(play(T5, [[1,'Nana hunts.'],[2,'Bela blocks.'],[1,'Nana plays Elder Impersonation: cancels the block attempt by Bob \u2014 that minion cannot try again.']]),T5), 'block:2'); eq(play(T5, [[1,'Nana hunts.'],[2,'Bela blocks.'],[1,'Nana plays Elder Impersonation: cancels the block attempt by Bob \u2014 that minion cannot try again.']]).act.failed.map(x => x.name), ['Bela'], 'and Bela is known as the one who tried');
});
test('a new action, a new phase and a new turn each end the one in progress', () => {
  let st = play(T5, [[1,'Nana bleeds for 1.'],[1,'Lisa hunts.']]); eq([st.act.kind, st.act.name, st.act.n], ['hunt','Lisa',2]);
  st = play(T5, [[1,'Phase: Influence.']], st); eq([st.act.step, st.phase], ['over','influence']); st = play(T5, [[2,{ k:'turn', seat:2 }]], st); eq([st.act, st.turn, st.phase], [null,2,null]);
});
test('the state is never written in place', () => { const a = play(T5, [[1,'Nana bleeds for 1.']]), copy = JSON.stringify(a); R.step(a, 2, say('No block'), T5); R.step(a, 2, R.read('Bela blocks.'), T5); eq(JSON.stringify(a), copy); });

console.log('\nPolitics [rulebook:politics]');
test('a political action: blocks, terms, votes from everybody, the count, the result', () => {
  let st = play(T5, [[1,'Nana calls a political action.']]); eq([st.act.kind, st.act.st, st.act.order], ['political',1,[2,5]]);
  st = play(T5, [[2, say('No block')],[5, say('No block')]], st); eq(who(st,T5), 'word:1');
  st = play(T5, [[1, say('It resolves')]], st); eq([st.act.step, who(st,T5)], ['vote','terms:1']);
  st = play(T5, [[1,'Referendum terms \u2014 Kine Resources Contested: Bob \u22123, Clara \u22121.']], st); eq(who(st,T5), 'vote:2,3,4,5');
  st = play(T5, [[1,'Nana casts 3 votes for.'],[2,'Bela casts 2 votes against.'],[3, say('Pass')],[4, say('No')]], st); eq(who(st,T5), 'vote:2,5', 'a player who has voted may still add a card or the Edge');
  st = play(T5, [[2, say('Pass')],[5,'Zed casts 1 vote against.'],[5, say('Pass')]], st); eq(who(st,T5), 'count:1'); eq(st.act.ref.votes.map(v => v.seat+v.side+v.n), ['1for3','2against2','5against1']);
  st = play(T5, [[1,'Vote: 3 for vs 3 against \u2014 vote fails.']], st); eq([who(st,T5), st.act.ref.done.ok], ['result:1',false]);
  st = play(T5, [[1,'Referendum fails \u2014 Kine Resources Contested: no effect.']], st); eq([st.act.step, st.act.out, R.carried(st.act)], ['over','success',false], 'the political action succeeded, its referendum did not');
});
test('a bot\'s referendum: the terms come before the announcement', () => {
  const st = play(T5, [[1,'Referendum terms \u2014 Parity Shift: Bob \u22123, Anna +3.'],[1,'Nana calls a political action.']]); eq([st.act.ref.card, st.act.ref.txt], ['Parity Shift','Bob \u22123, Anna +3']); eq(st.terms, null);
  eq(play(T5, [[2,'Referendum terms \u2014 Parity Shift: Bob \u22123.'],[1,'Nana calls a political action.']]).act.ref.card, null, 'another Methuselah\'s terms are not hers');
});
test('terms in words, there and back', () => { eq(R.termsText({ 2:-3, 3:-1, 1:2 }, T5), 'Anna +2, Bob \u22123, Clara \u22121'); eq(R.readTerms('Bob \u22123, Clara -1, Anna +2', T5), { 1:2, 2:-3, 3:-1 }); eq(R.termsText({}, T5), 'no pool changes'); eq(R.readTerms('no pool changes', T5), {}); });
test('the counters alone can open a referendum or a combat (a blood hunt, a combat from a card in play)', () => {
  let st = play(T5, [[1,{ k:'tally', mode:'vote', a:0, b:0 }]]); eq([st.act.step, st.act.loose, who(st,T5)], ['vote',true,'vote:1,2,3,4,5'], 'nobody called it: everybody is asked');
  st = play(T5, [[1,{ k:'tally', mode:'combat', ph:0 }]]); eq([st.act.step, st.act.loose], ['fight',true]); st = play(T5, [[1,{ k:'tally', mode:null }]], st); eq(st.act.step, 'over');
  st = play(T5, [[1,{ k:'turn', seat:1 }],[2,{ k:'tally', mode:'block' }]]); eq([st.act.by, st.act.step, st.act.att.by, st.act.loose], [1,'attempt',2,true], 'the block counters against an action nobody wrote down');
});

console.log('\nStolen blood [rulebook:steal-blood]');
test('the rulebook\'s own example: Chrysanthemum steals 2 from an Underbridge Stray that strikes for 1', () => {
  const c = R.steal({ blood:4, cap:5, n:2 }, { blood:2, n:0 }), a = R.steal({ blood:2, n:0 }, { blood:4, cap:5, n:2 });
  eq(c, { blood:5, lost:0, got:1 }, 'she has 6, but her capacity is only 5'); eq(a, { blood:0, lost:2, got:0 }, 'the ally has no life left');
  eq(R.damage(1, 0, c.blood, 0).left, 4, 'the stolen blood mends the damage of the same pair');
});
test('nobody loses more than they have, and a vampire above its capacity keeps what it had', () => {
  eq(R.steal({ blood:1, cap:6, n:0 }, { blood:3, cap:8, n:4 }), { blood:0, lost:1, got:0 }); eq(R.steal({ blood:3, cap:8, n:4 }, { blood:1, cap:6, n:0 }), { blood:4, lost:0, got:1 }); eq(R.steal({ blood:4, cap:5, n:2 }, { blood:5, cap:5, n:2 }), { blood:4, lost:2, got:2 });
});

console.log('\nAnswers in chat, and what lies around an action');
test('chat that is an answer, and only the whole message', () => {
  eq([R.hear('No votes from me.'), R.hear(' abstain '), R.hear('no block'), R.hear('It resolves.'), R.hear('Block!')], [{ k:'abstain' }, { k:'abstain' }, { k:'say', p:'No block' }, { k:'say', p:'It resolves' }, { k:'say', p:'Block!' }]);
  eq([R.hear('no block from me unless you bleed for 5'), R.hear('pass the salt'), R.hear('')], [null, null, null]);
});
test('a bot that says it has no votes has voted', () => {
  const B = { live:[1,2,3], name:{ 1:'Ann', 2:'Bob', 3:'Cid' }, bot:{ 2:true, 3:true } }; let st = play(B, [[1,'Nana calls a political action.'],[2, say('No block')],[3, say('No block')],[1,'Referendum terms \u2014 X: no pool changes.']]);
  eq(who(st,B), 'vote:2,3'); st = R.step(st, 2, R.hear('No votes from me.'), B); eq(who(st,B), 'vote:3'); st = play(B, [[3,'Cid casts 2 votes for.']], st); eq(who(st,B), 'count:1', 'a bot casts everything at once');
});
test("a bot's 'Block!' before the line that names its blocker: the attempt waits for the name, and a Pass instead of a name takes the shout back", () => {
  const TB = { live:[1,2,3], name:{ 1:'Anna', 2:'Bob', 3:'Clara' }, bot:{ 2:true } }; let st = play(TB, [[1,'Nana hunts.'],[2,say('Block!')]]); let q = R.ask(st, TB, null); eq([st.act.step, q.nameless, st.act.att.name], ['attempt',true,null]);
  st = play(TB, [[2,'Bela attempts to block.']], st); q = R.ask(st, TB, null); eq([q.what, q.nameless, st.act.att.name], ['intercept',false,'Bela']); eq(play(TB, [[2,say('Pass')]], st).act.att.name, 'Bela', 'with a blocker named, its Pass only says that it adds nothing');
  st = play(TB, [[1,'Nana hunts.'],[2,say('Block!')],[2,say('Pass')]]); eq([st.act.step, st.act.att, st.act.no[2], st.act.order[st.act.at]], ['block',null,true,3], 'no route to a blocker: Clara is next');
  st = play(T5, [[1,'Nana hunts.'],[2,say('Block!')]]); eq(R.ask(st, T5, null).nameless, false, 'a person may leave it at the shout'); eq(play(T5, [[2,say('Pass')]], st).act.step, 'attempt'); eq(play(T5, [[2,say('No block')]], st).act.step, 'block', 'but may take it back');
});
test('the combat counters ahead of the verdict line: the same block, the same two combatants', () => {
  const f = [[1,'Nana hunts.'],[2,'Bela blocks.'],[1,{ k:'tally', mode:'combat', from:'block' }]]; let st = play(T5, f.concat([[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.']])); eq([st.act.step, st.act.fight.via, st.act.fight.a.name, st.act.fight.b.name, st.act.fight.b.seat, st.act.blocker.name], ['fight','block','Nana','Bela',2,'Bela']);
  st = play(T5, f.concat([[2,'Block: Stealth 1 vs Intercept 0 \u2014 block fails.']])); eq([st.act.step, st.act.fight, st.act.failed[0].name], ['block',null,'Bela']);                         // opened too early: the attempt failed after all
  st = play(T5, [[1,"Nana enters combat with Bob's Bela (Bum's Rush [pot])."],[2,say('No block')],[3,say('No block')],[1,say('It resolves')],[1,'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.']]); if(st.act.step === 'fight') eq(st.act.fight.b.name, 'Bela', 'a stray verdict line changes nothing in a combat the action itself began');
});
test('the blocker whose name came after the verdict', () => {
  const st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('Block!')],[1,'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.'],[2,'Bela attempts to block.']]); eq([st.act.step, st.act.fight.b.name, st.act.blocker.name], ['fight','Bela','Bela']);
});
test('becoming Anarch and a diablerie outside an action have lines of their own [rulebook:advanced-rules-become-anarch] [rulebook:diablerie]', () => {
  eq(R.read('Nana: become Anarch.'), { k:'intent', kind:'anarch', name:'Nana' }); eq(R.read("Nana diablerises Bob's Bela."), { k:'diablerie', name:'Nana', to:'Bob', obj:'Bela' });
  eq(R.read('Nana attempts to rescue their own vampire from torpor. Target: Nora.').tref, 'Nora'); eq([R.anarchCost(0), R.anarchCost(2)], [2, 1]);
});
test('what a card keeps locked in the unlock phase [rulebook:1-unlock-phase]', () => {
  eq(R.staysLocked('[dom] Put this card on a vampire. The attached vampire does not unlock as normal.'), true);
  eq(R.staysLocked('If she successfully hunts, she does not unlock as normal during her next unlock phase.'), false, 'one time only: the table remembers it');
  eq([R.staysLocked("If Raphael's blood total is odd, he does not unlock as normal.", { blood:3 }), R.staysLocked("If Raphael's blood total is odd, he does not unlock as normal.", { blood:4 })], [true, false]);
});
test('the sentence of a card that speaks of a phase', () => {
  eq(R.phaseText('During your unlock phase, you can gain 1 pool. Burn option.', 'unlock'), 'During your unlock phase, you can gain 1 pool.'); eq(R.phaseText('Do not replace until your next unlock phase.', 'unlock'), null); eq(R.phaseText('+1 bleed.', 'master'), null);
});

test('what stays locked in the unlock phase: the contraction, the vampire in torpor, the card itself, an infernal minion [rulebook:1-unlock-phase] [rulebook:infernal]', () => {
  const s = R.staysLocked, on = { blood:3, zone:'ready' }, tp = { blood:3, zone:'torpor' };
  eq([s("Put this card on a ready vampire. This vampire doesn't unlock as normal.", on, 'on'), s('The vampire suffering this does not unlock during the unlock phase.', on, 'on')], [true, true]);
  eq([s("Put this card on a vampire. This card doesn't unlock as normal.", on, 'on'), s("Put this card on a vampire. This card doesn't unlock as normal.", {}, 'own')], [false, true], 'the card, not the vampire it lies on');
  const stake = "Strike: strength damage. In that case, this card is transferred to that vampire, and they don't unlock as normal during the unlock phase as long as they remain in torpor.".replace('they remain', 'he or she remains');
  eq([s(stake, on, 'on'), s(stake, tp, 'on'), s(stake, Object.assign({ given:true }, tp), 'on'), s(stake, Object.assign({ given:true }, on), 'on')], [false, false, true, false], 'the one it was given to, while it is in torpor');
  eq([s('The Shackled minion does not unlock as normal during their unlock phases.', on, 'on'), s('The Shackled minion does not unlock as normal during their unlock phases.', Object.assign({ given:true }, on), 'on')], [false, true]);
  eq([s('The attached minion burns 1 counter from this card instead of unlocking as normal.', on, 'on'), s('They can burn this card during their unlock phase instead of unlocking as normal.', on, 'on'), s('They may choose not to unlock as normal and burn this card.', on, 'on')], [true, false, false], 'a choice keeps nothing locked');
  eq([s('Independent. Infernal. +1 bleed.', on), s('This vampire gets +1 stealth and is infernal.', on, 'on'), s('Requires an infernal vampire. Burn this card if this vampire is not infernal.', on, 'on')], [true, true, false]);
  eq([R.keepsLocked('Vampires with a capacity less than 4 do not unlock as normal during the unlock phase.'), R.keepsLocked('Ministries do not unlock as normal.'), R.keepsLocked('This ally does not unlock as normal.')], ['a vampire with a capacity less than 4', 'a Ministry', null], 'a card in play that speaks of many');
});
test('what a card says of a phase: which sentence, whose phase it is, and who does it', () => {
  const L = (t, p, o) => R.phaseLines(t, p, o).map(x => x.who + (x.you ? '+you' : '') + (x.to ? '+to' : '') + ': ' + x.txt);
  eq(L('Camarilla Prince of Testville: During your unlock phase, you may look at a card. +1 bleed.', 'unlock'), ['me+you: During your unlock phase, you may look at a card.'], 'without what the vampire is');
  eq(L('Unique. During your unlock phase, move 1 counter from your pool to this card. During each other Methuselah\'s unlock phase, that Methuselah burns 1 pool.', 'unlock'), ['me: During your unlock phase, move 1 counter from your pool to this card.', 'others+to: During each other Methuselah\'s unlock phase, that Methuselah burns 1 pool.'], 'every sentence');
  eq([L('During your prey\'s unlock phase, they burn 1 pool.', 'unlock')[0], L('During their unlock phase, the attached minion burns 1 blood.', 'unlock')[0], L('A Methuselah not controlling a ready Anarch burns 1 pool during their unlock phase.', 'unlock')[0], L('During any Methuselah\'s unlock phase, you can lock this card.', 'unlock')[0].split(':')[0], L('Dr. Stage can burn 1 blood to unlock during your minion phase.', 'minion')[0]], ['prey+to: During your prey\'s unlock phase, they burn 1 pool.', 'host: During their unlock phase, the attached minion burns 1 blood.', 'all+to: A Methuselah not controlling a ready Anarch burns 1 pool during their unlock phase.', 'all+you', 'me: Dr. Stage can burn 1 blood to unlock during your minion phase.']);
  eq([L('Put this card on a vampire who was moved to the ready region during your influence phase.', 'influence'), L('Only usable during your influence phase.', 'influence'), L('Do not replace until your next unlock phase.', 'unlock'), L('You get +1 hand size until your next unlock phase.', 'unlock'), L('This vampire does not unlock as normal during your unlock phase.', 'unlock')], [[], [], [], [], []], 'how it is played, how long it lasts, and what others look after');
  const m = R.phaseLines('Burn this card during your next unlock phase.', 'unlock')[0], c = R.phaseLines('When moved to the ready region in your influence phase, this vampire burns 2 blood.', 'influence')[0]; eq([m.next, c.came], [true, true], 'said of one moment only');
  eq([L('After the end of your minion phase, burn Stage.', 'minion'), L('After the end of your minion phase, burn Stage.', 'influence').length, L('Burn this card at the end of the turn.', 'discard').length, L('If Stage is unlocked at the start of your turn, your predator takes control of him.', 'unlock').length], [[], 1, 1, 1], 'the turn begins with the unlock phase and ends with the discard phase [rulebook:4-detailed-turn-sequence]');
  eq([L('Burn this card at the end of the turn.', 'discard')[0], L('Unlock this vampire at the end of the turn.', 'discard')[0], L('During this vampire\'s unlock phase, its controller can look at a hand.\nAs above, but during any unlock phase.', 'unlock').join('|'), L('During this acting vampire\'s unlock phase, look at a hand.', 'unlock')[0], L('You can burn this card during any unlock phase.', 'unlock')[0]], ['all: Burn this card at the end of the turn.', 'me: Unlock this vampire at the end of the turn.', 'all: During this vampire\'s unlock phase, its controller can look at a hand. As above, but during any unlock phase.', 'me: During this acting vampire\'s unlock phase, look at a hand.', 'all+you: You can burn this card during any unlock phase.'], 'the turn it is, whoever has it; and a level that widens the sentence before it');
  eq([L('If Stage is ready during your master phase, you may draw a card.', 'master', { m:{ zone:'torpor' } }).length, L('If Stage is ready during your master phase, you may draw a card.', 'master', { m:{ zone:'ready' } }).length, L('If this ally has less than 3 life during your unlock phase, it gains 1 life.', 'unlock', { m:{ zone:'ready', life:3 } }).length], [0, 1, 0], 'and only while it is so');
  eq([L('[MERGED] During your master phase, you may move 1 blood.', 'master'), L('[MERGED] During your master phase, you may move 1 blood.', 'master', { merged:true })], [[], ['me+you: During your master phase, you may move 1 blood.']]);
  eq([L('Put this card on a minion. Burn this card during their discard phase.\nAs above, but burn this card during your unlock phase.', 'discard'), L('During your unlock phase, this vampire can gain 1 blood.\nAs above, but this vampire can gain 2 blood.', 'unlock')], [[], ['me: During your unlock phase, this vampire can gain 1 blood. As above, but this vampire can gain 2 blood.']], 'the level it was played at changes the sentence before it'); eq(L('During their unlock phase, they can burn 1 pool to unlock.\nAs [aus][chi] above, but without the option to burn pool to unlock.', 'unlock'), []);
});
test('what a card starts with: counters, blood, the life of an ally it becomes, one for each of a kind', () => {
  const k = (t, x) => R.starts(t, null, x);
  eq([k('Put this card in play with 4 counters.'), k('Put this card in play with 4 blood.'), k('Put 5 blood on this card when it is played.'), k('Put this card on the acting vampire and put 3 ward counters on this card.'), k('Put this card in play; it becomes a mortal ally with 1 life, 0 strength and 0 bleed.')], [{ n:4, kind:'counter' }, { n:4, kind:'blood' }, { n:5, kind:'blood' }, { n:3, kind:'counter' }, { n:1, kind:'life' }]);
  eq([k('Put this card in play and move 2X blood from the blood bank to this card.', 3), k('Put this card on a vampire and put X+1 counters on this card.', 2), k('This location comes into play with 1 counter for each Ravnos you control.')], [{ n:6, kind:'blood' }, { n:3, kind:'counter' }, { n:1, kind:'counter', each:'Each Ravnos you control' }]);
  eq([k('You may use a master phase action to put 1 blood counter on this card.'), k('During your unlock phase, put a counter on this card.'), k('Put 1 poison counter on this card each time this vampire plays a card.'), k('Place that vampire in your ready region with 1 blood.')], [null, null, null, null], 'later, or on something else'); eq(R.counters('Put this card in play with 4 counters.'), 4);
});
test('what a rescue, leaving torpor and becoming Anarch cost when a card says so [advanced:3.7.7.3]', () => {
  const c = R.torporCost; eq([c('Rescuing a vampire from torpor costs Stage -1 blood.', 'by', { rescue:true }), c('Rescuing a vampire from torpor costs Stage 1 fewer blood.', 'by', { rescue:true }), c('Stage burns 1 less blood when rescuing a vampire in torpor.', 'by', { rescue:true }), c('Rescuing Stage from torpor costs 1 additional blood.', 'of', { rescue:true }), c('The leave torpor action costs Stage 1 less blood.', 'by', { torpor:true }), c('Actions performed by vampires in torpor cost +1 blood.', 'all', { torpor:true })], [-1, -1, -1, 1, -1, 1]);
  eq([c('Rescuing an older vampire from torpor costs +1 blood.', 'all', { rescue:true }), c('Rescuing an older vampire from torpor costs +1 blood.', 'all', { rescue:true, older:true }), c('Rescuing a non-Tremere vampire from torpor costs this vampire -2 blood.', 'by', { rescue:true, clans:['Tremere'] }), c('Rescuing Stage from torpor costs 1 additional blood.', 'by', { rescue:true }), c('The leave torpor action costs Stage 1 less blood.', 'by', { rescue:true })], [0, 1, 0, 0, 0]);
  eq([R.anarchCost(0, ['The action to become Anarch costs vampires you control 0 blood.']), R.anarchCost(0, ['+1 bleed.']), R.anarchCost(1, [])], [0, 2, 1]);
});
test('the stealth of one kind of action: hunts do not all have +1 [rulebook:default-stealth-in-hunt]', () => {
  const k = (t, kind, dir) => R.kindStealth(t, { kind, dir:!!dir });
  eq([k('Stage does not get the usual +1 stealth when hunting.', 'hunt'), k('Camarilla: Stage gets +1 stealth when hunting.', 'hunt'), k('Camarilla: Stage gets +1 stealth when hunting.', 'political'), k('This minion gets +1 stealth during hunt, recruit and employ actions.', 'employ'), k('Stage gets +1 stealth during hunt actions and -1 stealth during other actions.', 'bleed', true)], [-1, 1, 0, 1, -1]);
  eq([k('Stage gets +1 stealth on undirected actions.', 'equip'), k('Stage gets +1 stealth on undirected actions.', 'bleed', true), k('Stage gets +1 stealth when bleeding a Methuselah who controls a Ventrue.', 'bleed', true), k('While you have the Edge, Stage gets +1 stealth when bleeding.', 'bleed', true)], [1, 0, 0, 0], 'a phrase that says more than the kind is the player\'s');
});
test('printed exceptions: who does not lock, and no blood hunt [rulebook:3-minion-phase] [rulebook:the-blood-hunt]', () => {
  const V = cap => ({ vampire:true, cap, clans:[] }), ally = { vampire:false, cap:0, clans:[] }, me = V(6), t = 'She does not lock for blocking an ally or a vampire with capacity 4 or less.';
  eq([R.noLock(t, 'block', me, V(4)), R.noLock(t, 'block', me, V(5)), R.noLock(t, 'block', me, ally), R.noLock("This vampire doesn't lock for successfully blocking.", 'block', me, V(9)), R.noLock('They may burn a blood instead of locking for the block.', 'block', me, V(2))], [true, false, true, true, false]);
  eq([R.noLock('Older vampires do not lock for successfully blocking Stage.', 'blocked', me, V(3)), R.noLock('Older vampires do not lock for successfully blocking Stage.', 'blocked', me, V(8)), R.noLock('Stage does not lock when performing a recruit ally action.', 'recruit'), R.noLock('Stage does not lock when performing a recruit ally action.', 'equip')], [true, false, true, false]);
  eq([R.noHunt('Blood hunts cannot be called on Stage.', 'by'), R.noHunt('If Stage is diablerized, no blood hunt can be called.', 'of'), R.noHunt('Blood hunts cannot be called on Stage.', 'of'), R.noHunt('Blood hunt referendums get 2 additional votes.', 'by')], [true, true, false, false]);
});
test('an out-of-turn master, and the moment of one\'s own turn that its text allows [rulebook:advanced-rules-out-of-turn] [advanced:6.6.2]', () => {
  eq([R.outOfTurn('Out-of-turn. Only usable when another Methuselah plays a master card.'), R.outOfTurn('Master: out-of-turn. Trifle.\nUsable on your own turn.'), R.outOfTurn('Out-of-turn. Only usable after you move a Giovanni to your ready region during your influence phase.'), R.outOfTurn('Unique master.\nCancel an out-of-turn master card.'), R.outOfTurn('Out-of-turn. Do not replace until your unlock phase.')], [{ own:null }, { own:'turn' }, { own:'influence' }, null, { own:null }]);
});
test('whom a referendum chooses is one of its terms [advanced:3.7.5.2]', () => {
  const w = t => { const x = R.pollWant(t, null, ['Political Action']); return x && [x.want.kind, x.put]; };
  eq([w('Choose a ready vampire. Successful referendum means this card is put on the chosen vampire.'), w('Choose a ready younger vampire. Successful referendum means the chosen vampire is moved to the uncontrolled region.'), w('Choose a Methuselah. Successful referendum means the chosen Methuselah gets the Edge.'), w('Choose an equipment and a vampire. Successful referendum means the chosen vampire takes control of it.'), R.pollWant('Choose a ready vampire. Put this card on the chosen vampire.', null, ['Master'])], [['vampire', true], ['vampire', false], null, null, null]);
});
test('a combat one side closed too early is the same combat when the other fights on', () => {
  let st = play(T5, [[1,'Nana hunts.'],[2,'Bela blocks.'],[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.'],[1,{ k:'tally', mode:'combat', from:null }],[1,{ k:'tally', mode:null, from:'combat', res:true }]]); eq(st.act.out, 'blocked'); const n = st.act.n;
  st = R.step(st, 2, { k:'tally', mode:'combat', from:null }, T5); eq([st.act.n, st.act.step, st.act.fight.a.name, st.act.fight.b.name], [n, 'fight', 'Nana', 'Bela']);
});

console.log('\nAdditional strikes [rulebook:advanced-rules-additional-strikes]');
test('how many a card gives, and which cards only speak of them', () => {
  const x = t => R.modes(t).map(m => m.extra || 0);
  eq([x('[cel] 1 additional strike (limited).\n[CEL] 2 additional strikes (limited).'), x('Strike: dodge, with 1 additional strike (limited).'), x('[pot] This vampire gets an additional strike (limited) this round.'), x('The opposing minion cannot use any additional strikes this round.'), x('This vampire gets X additional strikes (limited) each round.')], [[1, 2], [1], [1], [0], [0]]);
});

test('the winner has the most victory points, even if ousted; a tie has none [rulebook:5-ending-the-game]', () => {
  eq(R.winner([{ seat:1, vp:3 }, { seat:2, vp:0 }, { seat:3, vp:1 }]), 1); eq(R.winner([{ seat:1, vp:2 }, { seat:2, vp:2 }, { seat:3, vp:1 }]), 0); eq([R.winner([{ seat:1, vp:0 }, { seat:2 }]), R.winner([])], [0, 0]); eq(R.winner([{ seat:4, vp:1.5 }, { seat:2, vp:1 }]), 4);
});
test('every way a bot announces an action card: on a minion, for a retainer or a piece of equipment, a card put in play, another\'s vampire rescued', () => {
  const k = l => { const f = R.read(l); return f && [f.k, f.kind, f.name, f.card || null, f.lvl || null, f.verb || null, f.obj || null]; };
  eq(k('Lenny (G6) plays Preternatural Strength [pot] \u2014 on themselves (+1 strength).'), ['act','cardU','Lenny (G6)','Preternatural Strength','pot','on','Lenny (G6)']); eq(k('Zara plays Some Card [cel][THA] \u2014 on Bob Smith.'), ['act','cardU','Zara','Some Card','cel][THA','on','Bob Smith']);
  eq(k('Nana plays A Card [ANI] \u2014 employs Raven Spy.'), ['act','cardU','Nana','A Card','ANI','for','Raven Spy']); eq(k('Nana plays A Card [tha] \u2014 fetches .44 Magnum.'), ['act','cardU','Nana','A Card','tha','for','.44 Magnum']); eq(k('Nana plays A Card \u2014 puts it in play.'), ['act','cardU','Nana','A Card',null,null,null]);
  eq(R.read('Nana rescues Bob\u2019s Bela from torpor (Bela pays 1, Nana pays 1).'), { k:'act', kind:'rescueO', name:'Nana', to:'Bob', obj:'Bela' }); eq(k('Nana employs J. S. Simmons, Esq.')[1], 'employ', 'the plain line still is what it was');
  eq(R.read('Bob plays A Master \u2014 on Clara\'s Nora.'), { k:'play', name:'Bob', card:'A Master', lvl:null, tref:'Clara\'s Nora' }, 'a Methuselah\'s card on a minion is a card, not an action');
});
test('a bot that asks "Block?" about something no line described is acting all the same', () => {
  const B = { live:[1,2,3], name:{ 1:'Ann', 2:'Bob', 3:'Cid' }, bot:{ 1:true, 3:true } }, q = R.hear('Nana does a thing (+2 stealth). Block? \u2014 say "block" or "no"'); eq(q, null, 'an unknown verb is talk');
  const h = R.hear('Trainbot: Nana takes some new action (+2 stealth). Block? \u2014 say "block" or "no"'); eq([h.k, h.name, h.st, h.txt], ['asks','Nana',2,'Nana takes some new action (+2 stealth)']);
  let st = R.step(R.step(R.fresh(), 1, { k:'turn', seat:1 }, B), 1, h, B); eq([st.act.by, st.act.kind, st.act.name, st.act.st, st.act.txt, who(st, B)], [1,'cardU','Nana',2,'Nana takes some new action (+2 stealth)','block:2']);
  const n = st.act.n; st = R.step(st, 1, h, B); eq(st.act.n, n, 'asked again: the same action'); eq(R.step(R.step(R.fresh(), 2, { k:'turn', seat:2 }, B), 2, h, B).act, null, 'a player who writes such a sentence is talking'); eq(R.step(R.step(R.fresh(), 1, { k:'turn', seat:1 }, B), 3, h, B).act, null, 'and so is a bot out of turn');
});

test('what comes between a political action and its referendum: the word that it succeeds, and a combat that gives the action back', () => {
  let st = play(T5, [[1,'Referendum terms \u2014 A Vote: Bob \u22121.'],[1,'Nana calls a political action.'],[2, say('No block')],[5, say('No block')],[1,'Nana\u2019s political action succeeds \u2014 the referendum follows.']]); eq([st.act.step, st.act.ref.open], ['vote', true]);
  st = play(T5, [[3,'Clara locks Yawp Court \u2014 Nora enters combat with Anna\'s Nana.']], st); eq([st.act.step, st.act.fight.a.name, st.act.fight.a.seat, st.act.fight.b.name, st.act.fight.b.seat], ['fight','Nora',3,'Nana',1]);
  st = play(T5, [[3,{ k:'tally', mode:'combat', from:null }],[1,'Combat: 1 vs 1 damage dealt.'],[1,{ k:'tally', mode:null, from:'combat', res:true }]], st); eq([st.act.step, st.act.kind, st.act.fight, who(st, T5)], ['vote','political',null,'vote:2,3,4,5']);
});
test('a card that is a maneuver or a press, one that only mentions them, and the moment and the range a card asks for', () => {
  const m = (t, k) => R.modes(t).map(x => x[k] === undefined ? null : x[k]); eq([m('[cel] Maneuver or press.', 'man'), m('[cel] Maneuver or press.', 'press')], [[true], [true]]); eq([m('Maneuver, only usable to go to long range.', 'man'), m('[tha] Press, only usable to end combat.', 'press')], [['long'], ['end']]);
  eq([m('[obf][pot] Maneuver, only usable to get to close range, or press, only usable to continue combat.', 'man'), m('[obf][pot] Maneuver, only usable to get to close range, or press, only usable to continue combat.', 'press')], [['close'], ['continue']]); eq(m('[spi] Press, or maneuver with an optional press.', 'man'), [true]);
  const g = 'Only usable at close range before strikes are chosen.\n[pot] Grapple.\n[POT] As above, with 1 optional press.'; eq([m(g, 'press'), m(g, 'before'), m(g, 'rng')], [[null, null], ['strikes', 'strikes'], ['close', 'close']], 'an optional press is for later, not a press now'); eq(m('The opposing minion cannot maneuver or press this round.', 'press'), [null]);
  eq([m('[ani] Only usable before range is determined on the first round. This combat, this vampire gets +1 strength.', 'before'), m('[ani] Only usable before range is determined on the first round.', 'r1')], [['range'], [true]]); eq(m('[tem] Maneuver, or strike: dodge, with 1 optional maneuver.', 'man'), [true]); eq(!!R.modes('[tem] Maneuver, or strike: dodge, with 1 optional maneuver.')[0].strike, true);
});
test('a rush names its card and level, and a target that is considered the acting minion', () => {
  const r = l => { const f = R.read(l); return [f.kind, f.to, f.obj, f.card, f.lvl]; }; eq(r("Nana enters combat with Bob's Bela (Some Rush [cel][THA])."), ['rush','Bob','Bela','Some Rush','cel][THA']); eq(r("Nana enters combat with Bob's Bela (Haven Uncovered)."), ['rush','Bob','Bela','Haven Uncovered',null]); eq(r("Nana plays Deep Song [ANI] \u2014 rushes Bob's Bela."), ['rush','Bob','Bela','Deep Song','ANI']);
  const M = R.modes('[ani] \u24b9 Bleed with +1 bleed.\n[ANI] Frenzy. \u24b9 Enter combat with and lock a vampire. The target vampire is considered the acting minion during that combat.'); eq([!!M[0].first, !!M[1].first, !!M[1].rush], [false, true, true]);
  const st = play(T5, [[1,"Nana plays Deep Song [ANI] \u2014 rushes Bob's Bela."],[2, say('No block')],[1, say('It resolves')],[1,'Bela locks and is the acting minion this combat (Deep Song). Combat begins.']]); eq([st.act.step, st.act.first, st.act.fight.a.name, st.act.fight.b.name], ['fight','Bela','Nana','Bela'], 'the sides of the counter stay as they are: only who speaks first changes');
});
test('an action card cancelled as it is played: no action', () => { const st = play(T5, [[1,'Nana plays Deep Song [ANI] \u2014 rushes Bob\'s Bela.'],[2,'Bob locks Meditative Grove \u2014 Deep Song is cancelled (its cost is still paid).']]); eq([st.act.step, st.act.out], ['over','ended']); });

console.log('\nOnce a turn, once an action');
test('one bleed and one political action a turn, even for a minion that unlocks [rulebook:who-can-bleed] [rulebook:who-can-take-a-political-action]', () => {
  let st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('No block')],[1, say('It resolves')],[2, say('No reaction')]]);
  eq([R.did(st, 1, { name:'Nana' }, 'bleed'), R.did(st, 1, { name:'Nana' }, 'political'), R.did(st, 1, { name:'Nora' }, 'bleed'), R.did(st, 2, { name:'Nana' }, 'bleed')], [true, false, false, false]); eq(st.act.again, undefined);
  st = play(T5, [[1,'Nana bleeds for 2.']], st); eq(st.act.again, 'bleed', 'the second one is said to be one, never refused');
  st = R.step(st, 2, { k:'turn', seat:2 }, T5); eq(R.did(st, 1, { name:'Nana' }, 'bleed'), false, 'a new turn');
});
test('one action with the same card a turn, and two minions of one name are two minions [rulebook:who-can-perform-an-action-by-default]', () => {
  let st = R.step(R.step(R.fresh(), 1, { k:'turn', seat:1 }, T5), 1, { k:'act', kind:'cardU', name:'Nana', cid:'c1', card:'Govern the Unaligned' }, T5);
  eq([R.did(st, 1, { name:'Nana', cid:'c1' }, 'Govern the Unaligned'), R.did(st, 1, { name:'Nana', cid:'c1' }, 'Enchant Kindred'), R.did(st, 1, { name:'Nana', cid:'c2' }, 'Govern the Unaligned')], [true, false, false]);
  st = R.step(st, 1, { k:'act', kind:'hunt', name:'Nana', cid:'c1' }, T5); eq(st.act.again, undefined, 'a hunt is a hunt'); st = R.step(st, 1, { k:'act', kind:'cardU', name:'Nana', cid:'c1', card:'Govern the Unaligned' }, T5); eq(st.act.again, 'card');
});
test('a bounce is the same bleed, not a second one', () => {
  const st = play(T5, [[1,'Nana bleeds for 2.'],[2, say('No block')],[1, say('It resolves')],[2,'Bob bounces the bleed to Clara.'],[2,"Nana bleeds for 2. Target: Clara's pool."]]); eq([st.act.by, st.act.tg, st.act.again], [1, [3], undefined]);
});
test('the same minion plays the same modifier or reaction card once an action [rulebook:reaction-cards] [rulebook:1-action-is-announced]', () => {
  const st = play(T5, [[1,'Nana bleeds for 1.'],[1,'Nana plays Conditioning [dom].']]); eq([R.playedBefore(st.act, { name:'Nana' }, 'Conditioning'), R.playedBefore(st.act, { name:'Nana' }, 'Bonding'), R.playedBefore(st.act, { name:'Nora' }, 'Conditioning'), R.playedBefore(null, { name:'Nana' }, 'Conditioning')], [true, false, false, false]);
});
test('an action that ends with no effect', () => {
  const v = play(T5, [[1,'Nana bleeds for 1.']]); eq(play(T5, [[1,'Nana\u2019s action ends unsuccessfully.']], v).act.out, 'ended'); eq(play(T5, [[2,'Nana\u2019s action ends unsuccessfully.']], v).act.step, 'block', 'the acting side says so');
  const b = play(T5, [[1,'Nana hunts.'],[2,'Bela blocks.'],[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.']]); eq(play(T5, [[1,"Nana is blocked \u2014 Mirror Walk [THA]: Bob's Bela is locked; the action ends unsuccessfully."]], b).act.out, 'ended', 'Mirror Walk: no combat');
  const o = play(T5, [[1,'Nana bleeds for 1.'],[2, say('No block')]]); eq([o.act.step, R.step(o, 1, { k:'void' }, T5).act.out], ['open', 'ended'], 'corrected by hand with nobody blocking: still no effect');
});

console.log('\nPlaying a card: the part it plays, and who plays it');
/* the cards below are made up; their sentences are the templates the printed ones use */
const D = '\u24b9';
const card = (name, types, text, o) => Object.assign({ name, types: types.split('/'), text, disciplines: [], clans: [], pool: '', blood: '', conv: '' }, o);
const vamp = (o) => Object.assign({ name:'Nana', vampire:true, zone:'ready', locked:false, fresh:false, blood:4, cap:5, title:'', sect:'Camarilla', clans:['Toreador'], disc:['aus','DOM'], as:[], text:'Camarilla: Nana gets +1 bleed.' }, o);
const ally = (o) => Object.assign({ name:'Golem', vampire:false, zone:'ready', locked:false, fresh:false, blood:3, cap:0, title:'', sect:null, clans:[], disc:[], as:[], text:'Golem with 3 life. 2 strength, 0 bleed.' }, o);
test('the part a card plays follows the moment: a modifier on my own action, a reaction to another\'s, a combat card in my combat, an action card otherwise [rulebook:action-modifier-cards] [rulebook:reaction-cards]', () => {
  const p = (t, n) => R.part(t.split('/'), n); eq(p('Action Modifier/Reaction', { act:'mine', turn:true }), 'modifier'); eq(p('Action Modifier/Reaction', { act:'theirs' }), 'reaction'); eq(p('Action Modifier/Combat', { act:'mine', fight:true, turn:true }), 'combat'); eq(p('Action/Reaction', { turn:true }), 'action'); eq(p('Action/Reaction', { act:'theirs' }), 'reaction');
  eq(p('Action Modifier', { act:'after', turn:true }), 'modifier', 'after the resolution it is still a card on that action'); eq(['Master','Event','Conviction','Equipment','Power','Political Action'].map(t => p(t, {})), ['master','event','conviction','action','action','action']); eq(p('Vampire', {}), null);
  eq(['action','modifier','reaction','combat','master','event','conviction'].map(R.byMinion), [true,true,true,true,false,false,false], '[rulebook:minion-cards] a minion plays the first four; [rulebook:master-cards] its Methuselah the others');
});
test('who may play it: ready, unlocked for an action or a reaction, not an ally of this turn, with blood for it -- and only a vampire plays a political action [rulebook:requirements-for-playing-cards] [rulebook:political-action-cards] [rulebook:effect-in-recruit-ally]', () => {
  const act = card('Do It', 'Action', '+1 stealth action. Gain 1 pool.', { blood:'2' }), why = (c, m, p) => R.lacks(c, m, p || 'action').join('; ');
  eq(why(act, vamp()), ''); eq(why(act, vamp({ locked:true })), 'is locked'); eq(why(act, vamp({ blood:1 })), 'has 1 blood, it costs 2'); eq(why(act, vamp({ blood:0 })), 'has 0 blood, it costs 2; has no blood and must hunt'); eq(why(act, vamp({ zone:'torpor' })), 'is in torpor');
  eq(why(act, ally()), 'has no blood to pay with', '[advanced:1.7.5] an ally has life, not blood'); eq(why(card('Go', 'Action', 'Gain 1 pool.'), ally()), '', 'without a price in blood it may'); eq(why(card('Go', 'Action', 'Gain 1 pool.'), ally({ fresh:true })), 'came into play this turn');
  eq(why(card('Vote', 'Political Action', 'Each Methuselah burns 1 pool.'), ally()), 'is not a vampire'); eq(why(card('Gift', 'Power', '+1 stealth action.'), vamp()), 'is not an imbued');
  const re = card('Ear', 'Reaction', '[aus] +1 intercept.', { disciplines:['aus'] }), wk = card('Wake', 'Reaction', 'Only usable during another Methuselah\'s action.\nThis vampire wakes.'), lk = card('Cat', 'Reaction', '[ani] Only usable by a locked vampire. Unlock this vampire.');
  eq(why(re, vamp({ locked:true }), 'reaction'), 'is locked'); eq(why(wk, vamp({ locked:true }), 'reaction'), '', 'a wake is for the locked one'); eq(why(lk, vamp({ disc:['ani'] }), 'reaction'), 'is not locked');
  eq(why(card('Sly', 'Action Modifier', '[obf] +1 stealth.'), vamp({ zone:'torpor', disc:['obf'], acting:true }), 'modifier'), '', '[rulebook:torpor] a vampire in torpor may play modifiers during its own action');
});
test('Disciplines: superior includes inferior; "[aus] or [cel]" is either; an ally has only what it plays "as a vampire", at the basic level, and pays with its life [rulebook:disciplines] [rulebook:advanced-rules-allies]', () => {
  const c = card('Push', 'Action Modifier', '[dom] +1 bleed (limited).\n[DOM] +2 bleed (limited).', { disciplines:['dom'], blood:'1' }), M = m => R.usable(c.text, 'modifier').filter(k => R.mayUse(k, m)).map(k => k.at.join('')).join('|');
  eq(M(vamp()), 'dom|DOM'); eq(M(vamp({ disc:['dom'] })), 'dom'); eq(M(vamp({ disc:['pot'] })), ''); eq(R.lacks(c, vamp({ disc:['pot'] }), 'modifier'), ['has no Dominate']);
  const g = ally({ as:R.asVampire('Golem with 3 life. Golem can play cards requiring basic Dominate [dom] as a vampire.') }); eq(g.as, [{ d:'dom' }]); eq(M(g), 'dom'); eq(R.lacks(c, g, 'modifier'), [], 'its life is its blood for that card'); eq(R.lacks(c, Object.assign({}, g, { blood:0 }), 'modifier'), ['has 0 life, it costs 1']);
  const o = card('Any', 'Reaction', '[aus] or [cel] +1 intercept.', { disciplines:['aus','cel'], any:true }); eq(R.lacks(o, vamp({ disc:['cel'] }), 'reaction'), []); eq(R.lacks(o, vamp({ disc:['pot'] }), 'reaction').length, 1);
  const two = card('Two', 'Action Modifier/Reaction', '[myt] [REACTION] +1 intercept.\n[MYT] [ACTION MODIFIER] +1 stealth.', { disciplines:['myt'] }); eq(R.usable(two.text, 'modifier').map(m => m.at.join('')), ['MYT'], 'a card of two types: only the levels of the part it plays');
});
/* ---- who plays it, level by level (v2.6.195) ---- */
test('v2.6.195 what a level says, and only that: two lines at one level, what a level builds on, and several Disciplines at once', () => {
  const c = card('Three', 'Action', '[dom] '+D+' Bleed with +2 bleed.\n[dom] +1 stealth action. Add 2 blood to a younger vampire in your uncontrolled region.\n[DOM] As above, with 3 blood instead.', { disciplines:['dom'] }), M = R.modes(c.text, c.types);
  eq(M.map(m => R.said(c.text, m, true).length), [1,1,1]); eq(R.said(c.text, M[0])[0], D+' Bleed with +2 bleed.'); eq(R.said(c.text, M[1])[0].slice(0, 17), '+1 stealth action', 'the second line at the same level is its own'); eq(R.said(c.text, M[2]).length, 2, 'the line above it, and its own');
  const n = card('Many', 'Action Modifier', 'More than one Discipline can be used to play this card.\n[ani] +1 bleed.\n[cel] +1 stealth.\n[pre] +2 votes.', { disciplines:['ani','cel','pre'], any:true }), N = R.modes(n.text, n.types), j = R.join([N[0], N[2]]); eq(R.several(n.text), true); eq([j.bl, j.votes, j.st, j.at.join()], [1,2,undefined,'ani,pre']); eq(R.said(n.text, j).length, 3, 'the line for all, and the two that are used');
});
test('v2.6.195 each effect asks only for its own: "Only usable by a locked prince" is said of one option and not of the card [LSJ 20011204-3]', () => {
  const c = card('Domain', 'Reaction', 'Requires a prince or justicar.\n[REACTION] +2 intercept.\n[REACTION] Only usable by a locked prince or justicar. This vampire burns 1 blood to unlock and attempt to block with +2 intercept.'), M = R.usable(c.text, 'reaction', c.types), pr = o => vamp(Object.assign({ title:'prince' }, o));
  eq(M.map(m => R.misses(c, pr(), 'reaction', m)), [[],['is not locked']]); eq(M.map(m => R.misses(c, pr({ locked:true }), 'reaction', m)), [['is locked'],[]]); eq([R.lacks(c, pr(), 'reaction'), R.lacks(c, pr({ locked:true }), 'reaction')], [[],[]], 'one level is open: the card is'); eq(R.lacks(c, vamp(), 'reaction'), ['is not a prince or justicar']);
});
test('v2.6.195 the usual player, and the printed exceptions: another than the acting minion, one in torpor, one outside the combat, one that must be unlocked', () => {
  const P = (t, p) => R.players(t, p); eq(P('Only usable by a minion other than the acting minion.\n[aus] +1 stealth.', 'modifier'), { other:'only' }); eq(P('Only usable by a non-acting ready vampire.\n[pre] +2 votes.', 'modifier'), { other:'only' }); eq(P('Usable by a vampire in torpor.\n+1 bleed.', 'modifier'), { torpor:true }); eq(P('Only usable by a vampire not involved in the current combat.\nPrevent 1 damage.', 'combat'), { out:'only' });
  eq(P('This vampire wakes.', 'reaction'), { locked:true }); eq(P('Lock this vampire to give the acting minion +1 stealth.', 'modifier'), { open:true }, 'a price that needs an unlocked one'); eq(R.lacks(card('W', 'Action Modifier', 'Requires a ready unlocked vampire.\nCancel a card.'), vamp({ locked:true }), 'modifier'), ['is locked']);
});
test('v2.6.195 a trait is what stands in its own text as a word of its own, or what a card on it says; a text that only speaks of others does not give it', () => {
  const own = vamp({ sect:'Sabbat', text:'Sabbat. Black Hand: Nana gets +1 bleed.' }), talk = vamp({ sect:'Sabbat', text:'Sabbat: Nana gets +1 stealth when she bleeds a Methuselah who controls a Black Hand vampire.' }), n = R.need('Requires a ready Black Hand vampire.'); eq([R.meets(n, own), R.meets(n, talk)], [true,false]); eq(R.isA('Black Hand', vamp({ text:'Sabbat: x\nThis Sabbat vampire is Black Hand.' })), true); eq(R.isA('Red List', vamp({ text:'Independent. Red List: He gets +1 bleed.' })), true);
  const g = ally({ text:'Ghoul with 2 life. 1 strength, 0 bleed. This ally gets +1 strength in combat with a werewolf.' }); eq(['ghoul','werewolf','monster'].map(w => R.isA(w, g)), [true,false,true]); eq([R.isA('monster', ally({ text:'Mortal with 1 life.' })), R.isA('monster', vamp())], [false,true], 'neither a mortal nor an animal [rulebook:monster]');
  eq(R.meets(R.need('Requires a werewolf.'), ally({ text:'Unique werewolf with 4 life.' })), true); eq([vamp({ title:'baron', sect:'Anarch' }), vamp({ title:'prince' }), vamp({ title:'primogen' })].map(m => R.meets(R.need('Requires a baron or a vampire with a city title.'), m)), [true,true,false], 'prince, baron, archbishop [advanced:5.8.3]');
  eq([vamp({ title:'prince' }), vamp()].map(m => R.meets(R.need('Requires a non-titled Camarilla vampire.'), m)), [false,true]);
});
test('v2.6.195 "can play cards requiring a justicar as if she were a justicar": she meets it to play the card; her Methuselah does only when the text says "You and ..." [advanced:1.6.4]', () => {
  const k = vamp({ text:'Camarilla: Nana can play cards requiring a justicar as if she were a justicar.' }), y = vamp({ text:'Independent: You and Nana can play cards requiring a Tremere as if she were a Tremere.' }), vote = card('Vote', 'Political Action', 'Requires a justicar. Gain 1 pool.'), t = card('Work', 'Action', 'x', { clans:['Tremere'] });
  eq([R.lacks(vote, k, 'action'), R.lacks(vote, vamp(), 'action')], [[],['is not a justicar']]); eq([R.lacks(t, y, 'action'), R.lacks(t, vamp(), 'action')], [[],['is not Tremere']]); const seat = m => Object.assign({}, m, { seat:true }); eq([R.asIf(seat(k)).titles.length, R.asIf(seat(y)).clans.length], [0,1]);
});
test('v2.6.195 what a minion\'s own text, or a card on it, forbids it is a reason; a sentence with a condition is the table\'s [advanced:3.7.3.3]', () => {
  const blade = card('Blade', 'Equipment', 'Melee weapon.', { pool:'1' }), bar = card('Bar', 'Equipment', 'This equipment card represents a unique location and does not count as equipment while in play.', { pool:'1' }), no = vamp({ text:'Independent: Nana cannot have or use equipment.' });
  eq([R.lacks(blade, no, 'action'), R.lacks(bar, no, 'action')], [['cannot have equipment'],[]], 'the bar does not reach a location'); eq(R.lacks(card('Eye', 'Reaction', '+1 intercept.'), vamp({ text:'Nana cannot play reaction cards.' }), 'reaction'), ['cannot play reaction cards']); eq(R.lacks(card('Work', 'Action', 'x'), vamp({ text:'x\nThe attached minion cannot act or block.' }), 'action'), ['cannot act']);
  eq(R.lacks(card('Run', 'Combat', '[cel] Press.', { disciplines:['cel'] }), vamp({ disc:['cel'], text:'Nana cannot use cards requiring Celerity [cel].' }), 'combat'), ['cannot play cards that require Celerity']); eq(R.lacks(card('Work', 'Action', 'x'), vamp({ text:'Nana cannot act unless Bela is ready.' }), 'action'), []); eq(R.lacks(card('Call', 'Ally', 'Ghoul with 1 life.'), vamp({ text:'x\nThis vampire cannot recruit allies or employ retainers.' }), 'action'), ['cannot recruit allies']);
});
test('v2.6.195 an ally has life: it pays a blood cost only for a card it plays as a vampire; it waits a turn, unless its text says otherwise; a path is a requirement [advanced:5.5.1] [advanced:5.5.3] [rulebook:effect-in-recruit-ally] [advanced:5.7.6]', () => {
  const g = ally({ as:R.asVampire('Golem with 3 life. Golem can play cards requiring basic Dominate [dom] as a vampire.') }), push = card('Push', 'Action Modifier', '[dom] +1 bleed.', { disciplines:['dom'], blood:'1' }), any = card('Any', 'Action', 'x', { blood:'1' }); eq([R.bleeds(push, g, 'modifier', R.modes(push.text)[0]), R.bleeds(any, g, 'action')], [true,false]); eq(R.lacks(any, g, 'action'), ['has no blood to pay with']);
  eq(R.lacks(card('A', 'Action', 'x'), ally({ fresh:true }), 'action'), ['came into play this turn']); eq(R.lacks(card('A', 'Action', 'x'), ally({ fresh:true, text:'Golem with 3 life. This ally can perform actions the turn it is recruited.' }), 'action'), []); const s = 'Spectre with 1 life.\n[obl] Spectre with 1 life.\n[OBL] As above, and this ally can perform actions the turn it is recruited.'; eq(R.modes(s).map(m => R.atOnce(s, m)), [false,true], 'at the level it was recruited at');
  eq(R.asVampire('Ghoul with 2 life. This ally can play combat cards requiring basic Potence [pot] as an Anarch vampire.'), [{ d:'pot', only:'combat', sect:'Anarch' }]); const pa = card('Rite', 'Action', 'x', { path:'Path of Cathari' }); eq([R.lacks(pa, vamp({ path:null }), 'action'), R.lacks(pa, vamp({ path:'Path of Cathari' }), 'action')], [['does not follow the Path of Cathari'],[]]);
});
test('printed requirements: a title, a sect, a clan, a capacity -- and what a vampire\'s text mentions of other sects is not its own', () => {
  const L = (t, m, o) => R.lacks(card('X', 'Action', t, o), vamp(m), 'action').join('; ');
  eq(L('Requires a ready prince or justicar.', { title:'Prince of Testville' }), ''); eq(L('Requires a ready prince or justicar.', {}), 'is not a prince or justicar'); eq(L('Requires an Anarch.', {}), 'is not an Anarch'); eq(L('Requires an Anarch.', { sect:'Anarch' }), '');
  eq(L('Requires a vampire with capacity 7 or more.', {}), 'is not a vampire with capacity 7 or more'); eq(L('Requires a vampire with capacity above 4.', {}), ''); eq(L('Requires a non-titled, non-Anarch vampire.', { title:'Primogen' }).length > 0, true); eq(L('Requires a Laibon or non-titled vampire.', {}), '');
  eq(L('Gain 1 pool.', {}, { clans:['Ventrue'] }), 'is not Ventrue'); eq(R.need('Requires 1 or more other Gehenna events in play.'), null, 'the table looks after that one');
  eq(R.sectOf('Camarilla: Nana can enter combat with a Sabbat vampire as a '+D+' action.'), 'Camarilla'); eq(R.sectOf('Advanced, Independent: Nana ...'), 'Independent');
});

console.log('\nPlaying a card: its price');
test('blood from the minion, pool from its Methuselah; an action is paid for when it succeeds, every other card as it is played; X is chosen as it is played [advanced:1.7.1] [advanced:1.7.2]', () => {
  eq(R.cost({ pool:'3', blood:'', conv:'' }, 'master'), { pool:3, blood:0, conv:0, x:null, late:false }); eq(R.cost({ pool:'', blood:'1' }, 'action').late, true); eq(R.cost({ pool:'', blood:'X' }, 'modifier'), { pool:0, blood:0, conv:0, x:'blood', late:false });
});
/* ---- the price with every card in play (v2.6.195) ---- */
const ctx = o => Object.assign({ p:'action', mode:null, who:null, by:null, names:[], card:'', mine:true, ready:true, act:false, dir:false, bleed:false, there:() => true }, o);
const zed = vamp({ name:'Zed', clans:['Tzimisce'], disc:['VIC','cel'], sect:'Sabbat' }), zedSays = o => Object.assign({ by:zed, names:['Zed'] }, o);
const price = (c, q, o) => { o = o||{}; const b = R.bill(c, o.p||'action', o.mode||null, o.x, (q||[]).map(([t, x]) => R.toll(t, c, ctx(Object.assign({}, o, x))))); return b.pool+' pool, '+b.blood+' blood'; };
test('v2.6.195 a discount that is always there is in the price, for whom it says and for the cards it says; one that is locked, burned or chosen for is the player\'s [advanced:1.7.3]', () => {
  const vic = card('Skin', 'Combat', '[vic] Prevent 1 damage.', { blood:'1', disciplines:['vic'] }), lv = R.modes(vic.text)[0], loc = card('House', 'Master', 'Unique location.\nLock to gain 1 pool.', { pool:'3' }), gun = card('Pistol', 'Equipment', 'Gun. Strike: 2R damage.', { pool:'2' }), blade = card('Blade', 'Equipment', 'Melee weapon. Strike: strength +1 damage.', { pool:'2' });
  const T1 = 'Sabbat: Cards requiring Vicissitude [vic] cost Zed -1 blood.', T2 = 'Unique location.\nLocations cost you 1 less blood or pool.';
  eq(price(vic, [[T1, zedSays()]], { p:'combat', who:zed, mode:lv }), '0 pool, 0 blood'); eq(price(vic, [[T1, zedSays()]], { p:'combat', who:vamp({ disc:['vic'] }), mode:lv }), '0 pool, 1 blood', 'somebody else plays it');
  eq(price(loc, [[T2, {}]], { p:'master' }), '2 pool, 0 blood'); eq(price(loc, [[T2, { mine:false }]], { p:'master' }), '3 pool, 0 blood', '"you" is its controller'); eq(price(gun, [[T2, {}]], { who:zed }), '2 pool, 0 blood', 'no location'); eq(price(loc, [[T2, { own:true }]], { p:'master' }), '3 pool, 0 blood', 'the text of the card that is being paid for makes the others cheaper once it is in play, not itself');
  eq(price(blade, [['Weapons cost Zed 1 fewer pool.', zedSays()]], { who:zed }), '1 pool, 0 blood'); eq(price(gun, [['Non-weapon equipment cards cost minions you control -1 blood or pool to equip.', {}]], { who:zed }), '2 pool, 0 blood', 'a gun is a weapon');
  eq(price(gun, [['You can lock this location to reduce the cost of a card you play by 1 pool.', {}], ['Lock to have the next equipment cost 1 less pool.', {}]], { who:zed }), '2 pool, 0 blood', 'a choice is the player\'s');
  eq(price(card('Kin', 'Action', 'This card costs Ventrue 1 fewer pool.', { pool:'2' }), [['This card costs Ventrue 1 fewer pool.', { own:true }]], { who:vamp({ clans:['Ventrue'] }) }), '1 pool, 0 blood', 'what the card says of its own price');
});
test('v2.6.195 what adds to a cost is a cost: it is in the price, and a discount reaches it; a condition is kept; a second copy counts again [advanced:1.7.4] [advanced:1.7.2]', () => {
  const vic = card('Skin', 'Combat', '[vic] Prevent 1 damage.', { blood:'1', disciplines:['vic'] }), eye = card('Eye', 'Reaction', '+1 intercept.', { blood:'1' }), more = 'Combat cards cost Zed 1 additional blood.', less = 'Cards requiring Vicissitude [vic] cost Zed 1 fewer blood.', con = vamp({ name:'Conrad', cap:9 }), T = 'While Conrad is acting, reaction cards cost younger vampires 1 additional blood.';
  eq(price(vic, [[more, zedSays()]], { p:'combat', who:zed }), '0 pool, 2 blood'); eq(price(vic, [[more, zedSays()], [more, zedSays()]], { p:'combat', who:zed }), '0 pool, 3 blood'); eq(price(vic, [[more, zedSays()], [less, zedSays()], [less, zedSays()]], { p:'combat', who:zed }), '0 pool, 0 blood', 'the discount reaches the surcharge'); eq(price(vic, [[less, zedSays()], [less, zedSays()]], { p:'combat', who:zed }), '0 pool, 0 blood', 'never below nothing');
  eq([true, false].map(a => price(eye, [[T, { by:con, names:['Conrad'], acting:a, mine:false }]], { p:'reaction', who:vamp({ cap:5 }) })), ['0 pool, 2 blood','0 pool, 1 blood']); eq(price(eye, [[T, { by:con, names:['Conrad'], acting:true, mine:false }]], { p:'reaction', who:vamp({ cap:10 }) }), '0 pool, 1 blood', 'he is not younger');
  eq([true, false].map(r => price(vic, [['While Zed is ready, combat cards cost Tzimisce you control 1 less blood.', zedSays({ ready:r })]], { p:'combat', who:zed })), ['0 pool, 0 blood','0 pool, 1 blood']);
  eq([true, false].map(b => price(card('', '', '', { types:[] }), [['Bleed actions cost the attached minion 1 additional blood.', zedSays({ names:[] })]], { who:zed, act:true, bleed:b })), ['0 pool, 1 blood','0 pool, 0 blood'], 'an action taken without a card may cost something too');
});
test('v2.6.195 half the price comes first, then what is added and taken off; a level that is cheaper; X [advanced:1.7.2]', () => {
  const dear = card('Dear', 'Action', 'x', { blood:'3' }), H = 'Unique location.\nNon-action modifier cards costing blood cost this vampire half as much blood to play, rounded down.'; eq(price(dear, [[H, zedSays()]], { who:zed }), '0 pool, 1 blood'); eq(price(dear, [[H, zedSays()], ['Action cards cost Zed 1 additional blood.', zedSays()]], { who:zed }), '0 pool, 2 blood');
  const r = card('Owl', 'Retainer', '[ani] Animal with 1 life.\n[ANI] As above, but this card costs 1 fewer blood.', { blood:'2', disciplines:['ani'] }); eq(R.usable(r.text, 'action').map(m => R.bill(r, 'action', m, null, []).blood), [2,1]); eq(price(card('Tithe', 'Action Modifier', '+X stealth.', { blood:'X' }), [], { p:'modifier', who:zed, x:2 }), '0 pool, 2 blood');
});

console.log('\nPlaying a card: whom it is played on, and where it ends up');
test('a card that stays, stays: what it is put on, "Unique location." alone, a trophy, what a passed referendum puts in play; everything else is used once and burned', () => {
  const to = (t, ty, p, at) => { const u = R.puts(t, at || null, p || 'master', ty || ['Master']); return u ? u.to : null; };
  eq(to('Unique location.\nYou can lock this card to give a minion you control +2 intercept.'), 'play'); eq(to('Master: unique location.\nGain 1 pool during your unlock phase.'), 'play'); eq(to('Master. Trophy.\nThe vampire with this card gets +1 bleed.'), 'play'); eq(to('Put this card in play.'), 'play');
  eq(to('Put this card on a vampire you control.'), 'chosen'); eq(to('Trifle.\nMove 2 blood from a vampire you control to your pool.'), null); eq(to('Choose a location controlled by another Methuselah. Burn it.'), null); eq(to('Discard your hand and draw a new one. Do not replace this card until after you discard your hand.'), null); eq(to('Master: out-of-turn.\nCancel a master card as it is played. You may play this card during your turn.'), null);
  eq(to('+1 stealth action. Put this card on this acting vampire.', ['Action'], 'action'), 'self'); eq(to('Put this card on the acting minion.', ['Reaction'], 'reaction'), 'actor', 'somebody else is acting'); eq(to('[vic] Strike: 1 damage and put this card on the opposing minion.', ['Combat'], 'combat'), 'foe'); eq(to('Melee weapon.', ['Equipment'], 'action'), 'self'); eq(to('Golem with 3 life.', ['Ally'], 'action'), 'play');
  eq(to('Choose a ready vampire. Successful referendum means this card is put on the chosen vampire to represent the title of prince.', ['Political Action'], 'action'), 'chosen'); eq(to('Successful referendum means this card is put on this vampire to represent the title of archbishop.', ['Political Action'], 'action'), 'self'); eq(to('Successful referendum means each Methuselah burns 1 pool.', ['Political Action'], 'action'), null);
  eq(to('[obf] +1 stealth.\n[OBF] As above, and put this card on this vampire.', ['Action Modifier'], 'modifier', ['obf']), null, 'only at the level that says so'); eq(to('[obf] +1 stealth.\n[OBF] As above, and put this card on this vampire.', ['Action Modifier'], 'modifier', ['OBF']), 'self');
});
test('whom the player names as it is played -- and a referendum\'s choice is made when it is called, not when the action is announced [rulebook:targeting-of-cards] [rulebook:1-choose-the-terms]', () => {
  const w = (t, ty, p) => { const x = R.aim(t, null, p, ty); return x && [x.kind, x.side || '', x.ready ? 'ready' : ''].join(',').replace(/,+$/, ''); };
  eq(w('Put this card on a ready vampire you control.', ['Master'], 'master'), 'vampire,mine,ready'); eq(w(D+' Put this card on a minion controlled by another Methuselah.', ['Action'], 'action'), 'minion,others'); eq(w(D+' Enter combat with a minion.', ['Action'], 'action'), 'minion,others,ready', '[rulebook:combat] ready minions only, and never my own');
  eq(w(D+' Burn a location.', ['Action'], 'action'), 'other'); eq(w(D+' Your prey burns 2 pool.', ['Action'], 'action'), 'seat,prey'); eq(w(D+' Look at another Methuselah\'s hand.', ['Action'], 'action'), 'seat,others'); eq(w(D+' Bleed with +1 bleed.', ['Action'], 'action'), null, 'a bleed is at the prey'); eq(w('Choose a ready vampire. Successful referendum means this card is put on the chosen vampire.', ['Political Action'], 'action'), null);
  const W = R.want('a younger Sabbat vampire'), me = vamp({ cap:6 }); eq(R.suits(W, vamp({ sect:'Sabbat', cap:4 }), 'others', me), true); eq(R.suits(W, vamp({ sect:'Sabbat', cap:8 }), 'others', me), false); eq(R.suits(W, vamp(), 'others', me), false); eq(R.suits(R.want('an ally or younger vampire'), ally(), 'others', me), true);
});
/* ---- on whom, and where it ends up (v2.6.195) ---- */
test('v2.6.195 what a phrase asks for: whose, which clan, sect or Discipline, how old, where -- either of two, and what it lies on; words nobody knows are left for the player', () => {
  const W = t => { const w = R.want(t); return [w.side||'', w.kind, w.zone||''].join(); }; eq(['a ready vampire you control','a minion controlled by your prey','a vampire controlled by another Methuselah','a location controlled by your predator or prey','a gun on this minion','a non-Camarilla vampire in torpor'].map(W), ['mine,vampire,','prey,minion,','others,vampire,','beside,other,','mine,other,',',vampire,torpor']);
  const w = R.want('an ally or younger vampire'), by = vamp({ cap:5 }); eq(R.suits(w, ally(), 'others', by), true); eq([vamp({ cap:4 }), vamp({ cap:5 })].map(m => R.suits(w, m, 'others', by)), [true,false], 'an ally, or a vampire that is younger -- not only younger ones'); eq(R.unfit(w, vamp({ cap:6 }), 'others', by).length > 0, true, 'with the reason');
  const g = R.want('a Gangrel or Gangrel antitribu'); eq([['Gangrel'],['Gangrel antitribu'],['Tremere']].map(c => R.suits(g, vamp({ clans:c }), 'mine', null)), [true,true,false]); eq(R.want('a ready vampire you control who has burned a vampire this turn').left.length > 0, true); eq(R.suits(R.want('a location controlled by your predator or prey'), vamp(), 'prey', null), false);
  const lim = R.puts('Put this card on a vampire you control. Cannot be put on a vampire with superior Dominate [DOM].', null, 'master', ['Master']).want; eq([['dom'],['DOM']].map(d => R.suits(lim, vamp({ disc:d }), 'mine', null)), [true,false], 'a limit printed in a sentence of its own');
  const gun = R.want('a gun on this minion'), T = { types:['Equipment'], text:'Gun. Strike: 2R damage.', clans:[], disciplines:[] }; eq([R.unfitThing(gun, Object.assign({ host:by }, T), 'mine', by).length, R.unfitThing(gun, Object.assign({ host:vamp() }, T), 'mine', by).length > 0], [0,true]);
});
test('v2.6.195 whom the player names: the first thing a level chooses, also for a modifier and a reaction; nobody for a bleed; everybody it is aimed at when it is aimed at all of them; what you steal or take is another\'s [rulebook:targeting-of-cards]', () => {
  const A = (p, ty, t) => { const w = R.aim(t, null, p, [ty]); return w ? [w.side||'', w.kind].join() : null; }; eq(A('master', 'Master', 'Choose a vampire you control. The chosen vampire gains 2 blood.'), 'mine,vampire'); eq(A('action', 'Action', D+' Steal 1 blood from a younger vampire.'), ',vampire'); eq(A('action', 'Action', D+' Bleed with +1 bleed.'), null); eq(A('action', 'Action', D+' Lock all minions controlled by other Methuselahs.'), 'all,seat');
  eq(A('action', 'Action', D+' Choose a Methuselah. That Methuselah burns 1 pool.'), 'others,seat'); eq(A('modifier', 'Action Modifier', 'Choose an ally or younger vampire. That minion cannot block this action.'), ',minion'); eq(A('reaction', 'Reaction', 'Give another minion you control +1 intercept.'), 'mine,minion'); eq(A('action', 'Action', D+' Take control of a retainer.'), 'others,other'); eq(A('combat', 'Combat', 'Prevent 1 damage.'), null);
  const c = '[dom] '+D+' Take control of a younger vampire.\n[DOM] As above, but the vampire need not be younger.', M = R.modes(c); eq(M.map(m => !!(R.aim(c, m, 'action', ['Action'])||{}).younger), [true,false]);
});
test('v2.6.195 where it ends up, as its own sentence says: on its player, the acting or the opposing minion, on another Methuselah\'s side, out of the game, locked -- or only if something happens', () => {
  const G = (p, ty, t) => { const u = R.puts(t, null, p, [ty]); return u ? [u.to, u.when||'', u.locked ? 'locked' : ''].filter(Boolean).join(': ') : null; }; eq(G('modifier', 'Action Modifier', 'Put this card on this acting vampire. The vampire with this card gets +1 stealth.'), 'self'); eq(G('reaction', 'Reaction', 'Put this card on the acting minion. The minion with this card gets -1 stealth.'), 'actor'); eq(G('combat', 'Combat', 'Strike: put this card on the opposing minion.'), 'foe');
  eq(G('master', 'Master', 'Give this card to another Methuselah.'), 'seat'); eq(G('action', 'Action', 'Remove this card from the game to add 1 blood to this vampire.'), 'gone'); eq(G('master', 'Master', 'Put this card in play, locked. During your unlock phase, unlock it.'), 'play: locked'); eq(G('reaction', 'Reaction', 'If this vampire blocks, put this card on the acting minion.'), 'actor: this vampire blocks');
  eq(G('action', 'Political Action', 'Successful referendum means this card is put on a ready vampire you control and that vampire is an archbishop.'), 'chosen: this referendum passes'); eq(G('master', 'Master', 'Choose a card in your hand. Put it on a vampire you control.'), null, '"it" is the other card'); eq(G('master', 'Master', 'Requires a ready Anarch. Unique location.\nYou can lock this card to give an Anarch +1 stealth.'), 'play');
});
test('an action is directed by its own '+D+', not by one it makes possible later, and its stealth is its own ("Vampires can burn this card as a +1 stealth '+D+' action.")', () => {
  const f = t => { const m = R.modes(t)[0]; return [!!m.dir, m.ast === undefined ? null : m.ast]; };
  eq(f('+1 stealth action. Put this card in play. Vampires can burn this card as a '+D+' action.'), [false, 1]); eq(f(D+' Put this card on a vampire. Vampires can burn this card as a +1 stealth '+D+' action.'), [true, null]); eq(f('+2 stealth '+D+' action.\n'+D+' Burn a location.')[0], true); eq(f('This is a +3 stealth action.'), [false, 3]);
});

console.log('\nA minion\'s own way into combat');
test('"can enter combat with ... as a '+D+' action": on an ally, on a vampire, on a card it bears; and what a card lets others do to the one it is on', () => {
  const z = R.rushes('Zombie with 3 life. 0 strength, 0 bleed.\nThis ally can enter combat with a minion as a '+D+' action.', false); eq([z.st, z.cost, z.want.kind], [0, 0, 'minion']); const b = R.rushes('Independent: Bak can enter combat with a minion as a +1 stealth '+D+' action that costs 1 blood.', false); eq([b.st, b.cost, b.pay], [1, 1, 'blood']);
  eq(R.rushes('The bearer can enter combat with a minion as a +1 stealth '+D+' action.', false), null, 'the card itself does not'); eq(R.rushes('The bearer can enter combat with a minion as a +1 stealth '+D+' action.', true).st, 1);
  const h = R.rushedBy('Put this card on a vampire. Minions can enter combat with this vampire as a +1 stealth '+D+' action.', ''); eq([h.st, h.who], [1, 'Minions']); eq(R.rushes('Minions can enter combat with this vampire as a '+D+' action.', true), null, 'the one it is on is attacked, it does not attack');
  eq(R.among('Sabbat vampires', vamp({ sect:'Sabbat' })), true); eq(R.among('Sabbat vampires', vamp()), false); eq(R.among('Any vampire', ally()), false); eq(R.among('Minions', ally()), true); eq(R.among('Each ready minion you control', ally(), false), false); eq(R.among('Each ready minion you control', ally(), true), true);
  eq(R.rushAll('Each ready minion you control can enter combat with a minion controlled by your prey as a '+D+' action.').want.side, 'prey');
});

console.log('\nWhen a card is replaced');
test('at once, unless it says when [rulebook:drawing-cards]', () => {
  eq(R.replaceWhen('Gain 1 pool.'), null); const w = t => R.replaceWhen(t).when; eq(['until after this action','until after the action','until after combat','until your next unlock phase','until your unlock phase','until your next discard phase','until your influence phase','until after the current turn','as long as this card is in play','until a vampire commits diablerie','until a Methuselah is ousted','until your prey is ousted','until a vampire successfully hunts','until a vampire moves from torpor to the ready region'].map(x => w('Do not replace ' + x + '.')),
    ['action','action','combat','unlock','unlock','discard','influence','turn','inPlay','diablerie','oust','preyOust','hunt','untorpor']); eq(w('Do not replace this card until after you discard your hand.'), 'handGone'); eq(w('Do not replace until the moon is full.'), 'told', 'the player says when'); eq(R.replaceWhen('Any "Do not replace until" directive on that card is ended.'), null);
});
test('a delayed replacement is drawn at the first moment its condition is met [advanced:1.9.2]', () => {
  const now = o => Object.assign({ turn:7, mine:true, phase:2, act:null, over:false, fight:false, inPlay:true, outs:0, preyOut:false }, o), e = o => Object.assign({ when:'action', turn:7, phase:2, act:3, outs:0 }, o);
  eq(R.due(e(), now({ act:{ n:3, step:'fight' } })), false, 'blocked: not yet'); eq(R.due(e(), now({ act:{ n:3, step:'over' } })), false, 'cards may still be played after its resolution'); eq(R.due(e(), now({ act:{ n:3, step:'over' }, over:true })), true); eq(R.due(e(), now({ act:{ n:4, step:'block' } })), true); eq(R.due(e({ act:null }), now()), false); eq(R.due(e({ act:null }), now({ phase:3 })), true, 'no action was seen: the phase is over');
  eq(R.due(e({ when:'combat' }), now({ act:{ n:3, step:'fight' } })), false); eq(R.due(e({ when:'combat' }), now({ act:{ n:3, step:'over' } })), true); eq(R.due(e({ when:'unlock' }), now()), false); eq(R.due(e({ when:'unlock' }), now({ turn:8, mine:false, phase:0 })), false, 'somebody else\'s'); eq(R.due(e({ when:'unlock' }), now({ turn:9, phase:0 })), true); eq(R.due(e({ when:'unlock', phase:0 }), now({ phase:1 })), false, 'played in this very phase: the next one');
  eq(R.due(e({ when:'discard' }), now({ phase:4 })), true); eq(R.due(e({ when:'discard', phase:4 }), now({ phase:4 })), false); eq(R.due(e({ when:'turn' }), now({ turn:8, mine:false })), true); eq(R.due(e({ when:'inPlay' }), now()), false); eq(R.due(e({ when:'inPlay' }), now({ inPlay:false })), true); eq(R.due(e({ when:'oust' }), now({ outs:1 })), true); eq(R.due(e({ when:'preyOust' }), now({ outs:1 })), false); eq(R.due(e({ when:'told' }), now({ turn:99 })), false);
});
test('a card that is played after the blocks are declined, and one that locks the minion that plays it -- at the level that says so', () => {
  const f = t => R.modes(t).map(m => [!!m.late, !!m.lock, !!m.bounce].map(Number).join('')).join(' '); eq(f('Only usable if a minion is bleeding you, after blocks are declined.\n[dom] Lock this reacting vampire. Change the target of the bleed to another Methuselah.\n[DOM] As above, but do not lock this vampire.'), '111 101'); eq(f('[aus] +1 intercept.\n[AUS] Only usable if a minion is bleeding you, after blocks are declined. Lock this reacting vampire. Change the target of the bleed to another Methuselah.'), '000 111');
  eq(f('Lock this imbued before range is determined to end a combat.'), '000'); eq(f('[dem] Lock this vampire to unlock another ready minion.'), '010');
});
test('a card in play that delays the others: whose cards, which of them, until when -- they stack, the longest wins out [LSJ 20070320-1], and a delay ends with the card that imposed it [advanced:1.9.2]', () => {
  const h = t => R.holds(t).map(x => [x.of, x.when, x.raw].join('|')).join(' ; ');
  eq(h('Camarilla: Combat cards Nana plays are not replaced until your next unlock phase.'), 'self|unlock|until your next unlock phase'); eq(h('Sabbat: When Nana is acting, you do not replace any cards you play until the end of the action.'), 'me|action|until the end of the action'); eq(h('While she is unlocked, you do not replace cards you play during your turn until she locks or your turn ends.'), 'me|locks|until she locks or your turn ends');
  eq(R.holds('During an action, cards minions play requiring 1 or more Disciplines are not replaced until the end of that action or until a Methuselah\'s hand is empty.')[0].disc, true); eq(R.holds('Each time you would replace a card other than this card, instead burn 1 counter from this card.')[0].burn, 1); eq(h('Do not replace until your next unlock phase.'), '', 'its own clause is not about the others');
  const now = o => Object.assign({ turn:7, mine:true, phase:2, act:{ n:3, step:'over' }, over:true, here:() => true, free:() => true, empty:false }, o), e = o => Object.assign({ when:null, turn:7, phase:2, act:3 }, o), hold = (w, o) => [Object.assign({ when:w, by:'1:x' }, o)];
  eq(R.due(e({ also:hold('action') }), now()), true); eq(R.due(e({ when:'unlock', also:hold('action') }), now()), false, 'the card\'s own clause is the longer one'); eq(R.due(e({ when:'action', also:hold('unlock') }), now()), false, 'and here the other\'s'); eq(R.due(e({ also:hold('unlock') }), now({ here:() => false })), true, 'the card that delayed it has left play');
  eq(R.due(e({ also:hold('action', { empty:true }) }), now({ over:false, act:{ n:3, step:'block' }, empty:true })), true, 'a hand is empty'); eq(R.due(e({ also:hold('locks') }), now()), false); eq(R.due(e({ also:hold('locks') }), now({ free:() => false })), true); eq(R.due(e({ also:hold('locks') }), now({ turn:8 })), true); eq(R.due(e({ phase:0, also:hold('master') }), now({ phase:0 })), false); eq(R.due(e({ phase:0, also:hold('master') }), now({ phase:1 })), true);
});
test('a card that comes into play with counters: a printed number, at the level it is played at; one that has to be counted first is the player\'s', () => {
  eq(R.counters('Unique.\nPut this card in play with 4 counters.'), 4); eq(R.counters('Put this card in play with 10 nightmare counters.'), 10); eq(R.counters('[chi] Put this card in play with 1 counter.\n[CHI] As above, but this card comes into play with 2 counters.', ['CHI']), 2); eq(R.counters('This card comes into play with 1 counter for each Anarch you control.'), 0); eq(R.counters('Put this card in play. During your unlock phase, add 1 counter to this card.'), 0);
});
test('after the action: a card for a success, one for a block, and what unlocks', () => {
  const m = R.modes('Only usable after action resolution.\n[for] Only usable if the action was successful. Unlock this vampire.\n[FOR] Only usable if the action was blocked. Unlock this vampire.'); eq(m.map(x => [x.after, !!x.unlock]), [['success', true], ['blocked', true]]); eq(R.modes('[CEL] Only usable after resolution of a successful action. Unlock this vampire.')[0].after, 'success'); eq(!!R.modes('Unlock this vampire at the end of the turn.')[0].unlock, false);
});

test('v2.6.195 what a card leaves for its player to do: what it says beside its own place, its bleed and its combat -- also what follows \'put this card on X and\'; not what it is, nor what it does as long as it lies there', () => {
  const L = (t, p, types, at) => R.leaves(t, at || null, p, types.split('/'));
  eq(L('Master: trifle.\nPut this card on a vampire you control who has any amount of blood and move 2 to 5 blood from that vampire to your pool.\nWhile the attached vampire is ready, they get -1 bleed.', 'master', 'Master'), 'Move 2 to 5 blood from that vampire to your pool.');
  eq(L('Master.\nMove any amount of blood from a vampire you control to your pool.', 'master', 'Master'), 'Move any amount of blood from a vampire you control to your pool.'); eq(L('Master: unique location.\nLock to give a vampire you control +1 stealth.', 'master', 'Master'), '', 'a location');
  eq(L('Master. Investment.\nPut this card in play and move 5 blood from the blood bank to this card.', 'master', 'Master'), '', 'its counters are put on it'); eq(L('Put this card on a vampire and you can burn a card named <Stage Doll> (if any).', 'master', 'Master'), 'You can burn a card named <Stage Doll> (if any).');
  eq(L('Unique location.\nGain 4 pool when you put this card into play or gain control of it.', 'master', 'Master'), 'Gain 4 pool when you put this card into play or gain control of it.', 'a whole sentence'); eq(L('+1 stealth action.\nPut this card on this acting vampire and unlock.', 'action', 'Action'), 'Unlock.');
  const g = '[dom] \u24b9 Bleed with +2 bleed.\n[DOM] +1 stealth action. Add 3 blood to a younger vampire in your uncontrolled region.'; eq(R.modes(g).map(m => R.leaves(g, m, 'action', ['Action'])), ['', 'Add 3 blood to a younger vampire in your uncontrolled region.']);
});
test('v2.6.195 an action its own player takes back is over: the line that quotes it is no action, the late counter of a bot opens nothing, one of a player does, and the corrected total of a bleed is read as a total', () => {
  eq(R.read('Undo. (Nana hunts.)'), null); eq(R.read('Undo. (Nana adds +2 bleed (= 3).)'), null); let st = play(T5, [[1,'Nana hunts.'],[1,'Nana\u2019s action ends unsuccessfully.']]); eq([st.act.step, st.act.out, st.act.why], ['over','ended','void']);
  const B = Object.assign({}, T5, { bot:{ 2:true } }); ['block','combat','vote'].forEach(mode => eq(R.step(st, 2, { k:'tally', mode, from:null }, B).act.n, st.act.n, mode)); [1, 5].forEach(by => eq(R.step(st, by, { k:'tally', mode:'vote', from:null }, B).act.step, 'vote', 'a blood hunt is called after it'));
  st = play(T5, [[1,'Nana bleeds for 1.'],[1,'Nana adds +2 bleed (= 3).'],[1,'Nana adds +0 bleed (= 1).']]); eq(st.act.amt, 1); eq(play(T5, [[1,'Nana adds +0 bleed (= 0).']], st).act.amt, 0);
});
test('v2.6.195 leaving the phase ends the action, but where players do not share a screen the bled Methuselah still has the last word; when the turn is passed the bleed lands [rulebook:impulse]', () => {
  const st = play(T5, [[1,'Nana bleeds for 2.'],[1, say('It resolves')]]); eq(st.act.step, 'react'); eq(R.step(st, 1, { k:'phase', p:'influence' }, T5).act.out, 'success'); const on = R.step(st, 1, { k:'phase', p:'influence', keep:true }, T5); eq([on.act.step, on.phase], ['react','influence']);
  eq(R.step(on, 1, { k:'passTurn' }, T5).act.out, 'success'); eq(R.step(play(T5, [[1,'Nana bleeds for 2.']]), 1, { k:'passTurn' }, T5).act.out, 'ended', 'one nobody has resolved comes to nothing'); eq(R.step(play(T5, [[1,'Nana hunts.']]), 1, { k:'phase', p:'influence', keep:true }, T5).act.step, 'over');
});

console.log('\nWhat the bots say of the V5 cards (bot v0.7.0, PROTOCOL section 12)');
test('a card action says whom it is at: \'undirected\' asks the prey and the predator, \'at Bob\'s Bela\' asks Bob alone, and nobody else may answer for him [rulebook:who-may-attempt-to-block]', () => {
  const u = R.read('Nana (G2) plays Quiet Hymn [pre] \u2014 undirected: on themselves: +1 bleed.'), d = R.read("Nana (G2) uses Bone Whistle [ani+pro] \u2014 at Clara's Bela, the Grey (G4): burns 1 blood.");
  eq([u.kind, u.card, u.lvl, u.txt], ['cardU','Quiet Hymn','pre','on themselves: +1 bleed']); eq([d.kind, d.uses, d.card, d.lvl, d.to, d.obj, d.txt], ['card', true, 'Bone Whistle', 'ani][pro', 'Clara', 'Bela, the Grey (G4)', 'burns 1 blood']); eq(R.read('Nana plays Long Night [OBL] \u2014 at Clara: burns 3 pool.').to, 'Clara', 'a Methuselah, not a minion');
  let st = play(T5, [[1, "Nana (G2) uses Bone Whistle \u2014 at Clara's Bela: burns 1 blood."]]); eq(st.act.order, [3]); eq(who(st, T5), 'block:3'); eq(st.act.does, 'burns 1 blood'); st = play(T5, [[1, 'Nana (G2) plays Quiet Hymn [pre] \u2014 undirected: +1 bleed.']]); eq(st.act.order, [2,5]); eq(who(st, T5), 'block:2');
  eq(R.hear('Nana uses Bone Whistle at Clara\'s Bela \u2014 burns 1 blood (+1 stealth). Block?').card, 'Bone Whistle', 'the question in chat has the verb too');
});
test('the card\'s name ends where the bot begins to tell what it does; a level of two Disciplines is written dom+pro; empty brackets are no level', () => {
  eq(R.read('Nana plays Bold Lie: +3 bleed.'), { k:'play', name:'Nana', card:'Bold Lie', lvl:null, txt:'+3 bleed' }); eq(R.read('Nana plays Bold Lie [dom+pro]: the bleed is redirected to Bob.').lvl, 'dom][pro'); eq(R.read("Nana plays Cold Eye: Bela's stealth is 0.").card, 'Cold Eye'); eq(R.read('Nana plays Second Tradition: Domain.').card, 'Second Tradition: Domain');
  eq(R.read('Nana recruits War Beast [].').card, 'War Beast'); eq(R.read('Nana recruits War Beast [dom].').lvl, 'dom'); eq(R.read('Nana plays Bold Lie: +1 stealth.').k, 'boost', 'a number of stealth keeps its own reading'); { const f = R.read('Nana plays Bold Lie [OBF]: +1 stealth.'); eq([f.card, f.lvl, f.n], ['Bold Lie','OBF',1]); } eq(R.read('Bone Drone burns 1 blood of Nana: +1 stealth.').card, null, 'what is burned is no card'); eq(R.read('Bob (bot) plays with an open hand (Quiet Look).'), null);
});
test('the caller\'s card list settles where a name ends: the whole first, then the longest part before a colon or \'on\'', () => {
  const L = ['Shard','Shard: the Hunt','Night Watch','Blood Cup','Second Tradition: Domain'], is = n => L.indexOf(n) >= 0, N = l => { const f = R.cardNamed(R.read(l), is); return [f.card, f.txt || null, f.tref || null]; };
  eq(N('Bob plays Shard: the Hunt.'), ['Shard: the Hunt', null, null]); eq(N('Nana plays Night Watch: Bone Drone may block as though unlocked.'), ['Night Watch', 'Bone Drone may block as though unlocked', null]); eq(N('Bob plays Blood Cup on Bela, the Grey (G2).'), ['Blood Cup', null, 'Bela, the Grey (G2)']); eq(N('Nana plays Second Tradition: Domain.'), ['Second Tradition: Domain', null, null]); eq(N('Nana plays Home-made: +1 bleed.'), ['Home-made', '+1 bleed', null], 'a card the list does not have');
});
test('what is no action asks for no block: a retainer employed inside a combat, a recruit that says so, an outcome line', () => {
  const f = [[1,'Nana bleeds for 1.'],[2,'Bela blocks.'],[1,'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.']], st = play(T5, f.concat([[1,'Nana plays Pack Call [ani]: employs Grey Hound.']])); eq(st.act.step, 'fight'); eq(st.act.kind, 'bleed');
  eq(play(T5, [[1,'Nana employs Grey Hound (Piper: not an action, cannot be blocked).']]).act, null);
});
test('the bots\' combat lines begin with \'Bob combat \u2014\' and may end with what grants the maneuver or the press', () => {
  eq(R.read('Bob combat \u2014 Bela maneuvers to long (Watch Dogs).'), { k:'cmb', what:'maneuver', name:'Bela', r:'long', by:'Watch Dogs' }); eq(R.read('Bob combat \u2014 Bela presses to continue (Bela).').d, 'continue'); eq(R.read('Bela maneuvers to close.'), { k:'cmb', what:'maneuver', name:'Bela', r:'close' }); eq(R.read('Bela strikes with Cold Touch [obl]: Nana takes the card with 2 counters.').lab, 'Cold Touch'); eq(R.read('Bob combat \u2014 Bela does not maneuver.'), null, 'that is no maneuver');
});
test('what an action asks of those who answer it is said before the announcement, and goes with that seat\'s next action only -- or with the one under way; said twice, it is there once', () => {
  const T = l => { const f = R.read(l); return f && [f.t, f.who || null, f.no || null, f.n || 0, !!f.life, f.obj || null]; };
  eq(T('Iron Toll \u2014 minions burn 1 blood to attempt to block this action.'), ['toll','minions',null,1,false,null]); eq(T('Iron Toll \u2014 minions without Auspex burn 2 blood or life to attempt to block this action.'), ['toll','minions','Auspex',2,true,null]); eq(T('Harsh Word \u2014 Anarchs get \u22121 intercept this action.'), ['malus','Anarchs',null,1,false,null]); eq(T('Harsh Word \u2014 reaction cards cost +1 blood or life this action and are not replaced until it ends.'), ['reactCost',null,null,1,false,null]);
  eq(T('Harsh Word \u2014 the next reaction card this action costs +1 blood or life.'), ['nextCost',null,null,1,false,null]); eq(T('Nana (G6) \u2014 vampires with capacity 3 or less cannot block this action.'), ['capMax',null,null,3,false,null]); eq(T('Nana (G6) \u2014 minions burn the top card of their library to attempt to block this action.')[0], 'mill'); eq(T('Deep Sleep \u2014 minions cannot unlock this action.')[0], 'noUnlock'); eq(T("Soft Lie \u2014 Bob's Bela (G3) cannot block this action."), ['noBlock',null,null,0,false,'Bela (G3)']); eq(T("Soft Lie \u2014 Bob's Bela (G3) cannot play reaction cards this action.")[0], 'noReact');
  const L = ["Soft Lie \u2014 Bob's Bela cannot block this action.", 'Iron Toll \u2014 minions burn 1 blood to attempt to block this action.'], ks = st => (st.act.terms || []).map(x => x.k + ':' + x.seat); let st = play(T5, [[1,L[0]],[1,L[1]],[1,L[1]],[1,'Nana bleeds for 1.']]); eq(ks(st), ['noBlock:2','toll:0']); eq(st.act.terms[0].name, 'Bela'); eq(st.act.terms[0].src, 'Soft Lie');
  st = play(T5, [[1,L[1]]], st); eq(ks(st), ['noBlock:2','toll:0'], 'while the action is under way it is dropped as said already'); st = play(T5, [[1,'Harsh Word \u2014 minions get \u22121 intercept this action.']], st); eq(ks(st), ['noBlock:2','toll:0','malus:0'], 'a modifier in the middle of it');
  st = play(T5, [[2, say('No block')],[1, say('It resolves')],[2, say('No reaction')],[1,'Nora hunts.']], st); eq(ks(st), [], 'the next action has none of them'); eq(ks(play(T5, [[2,L[1]],[1,'Nana hunts.']])), [], 'another seat\'s words are not hers'); eq(ks(play(T5, [[1,L[1]],[1,{ k:'phase', p:3 }],[1,{ k:'phase', p:2 }],[1,'Nana hunts.']])), [], 'and they do not outlive the phase');
});
test('\'the next reaction card costs 1 more\' is spent by the first reaction card anybody else plays, and by nobody\'s before it', () => {
  let st = play(T5, [[1,'Harsh Word \u2014 the next reaction card this action costs +1 blood or life.'],[1,'Nana bleeds for 2.']]); ok(!st.act.terms[0].used); st = R.step(st, 1, { k:'play', name:'Nana', card:'Bold Lie', types:['Action Modifier'] }, T5); ok(!st.act.terms[0].used, 'my own modifier is none'); st = R.step(st, 2, { k:'play', name:'Bela', card:'Bent Mirror', types:['Reaction'] }, T5); eq(st.act.terms[0].used, 2);
});
test('a cancelled block attempt has failed: that minion cannot try again, another one of the same Methuselah may', () => {
  for (const l of ['Nana plays Red Veil: cancels the block attempt by Bob \u2014 that minion cannot try again.', 'Nana plays Red Veil: cancels the block attempt by Bob \u2014 Bela is locked and cannot try again.']){ const st = play(T5, [[1,'Nana bleeds for 1.'],[2,'Bela blocks.'],[1,l]]); eq(who(st, T5), 'block:2'); eq((st.act.failed || []).map(x => [x.by, x.name]), [[2,'Bela']], l); }
});
test('an action that the other side\'s card ends is over: after a block it was blocked and no combat follows, and a question that comes late starts no action of its own [RTR 20180719]', () => {
  const T = { live:T5.live, name:T5.name, bot:{ 1:true, 2:true } }, f = [[1,'Nana bleeds for 1.'],[2,'Bela blocks.'],[1,'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.'],[2,'Bela plays Old Oath [dom]: the action of Nana ends and they unlock; no combat.']]; let st = play(T, f); eq([st.act.step, st.act.out], ['over','blocked']); st = R.step(st, 1, { k:'tally', mode:'combat' }, T); eq([st.n, st.act.step], [1,'over'], 'counters that open late open no combat');
  st = play(T, [[1,"Nana enters combat with Bob's Bone Drone (Red Fist)."],[2,'Bob burns Loud Watch: the action at Bone Drone fails.']]); eq([st.act.step, st.act.out, st.act.why], ['over','ended','Loud Watch']); const n = st.n; st = R.step(st, 1, R.hear('Nana enters combat with Bone Drone (Red Fist, +0 stealth). Block?'), T); eq([st.n, st.act.step], [n, 'over']);
  st = play(T, [[1,'Nana bleeds for 1.'],[1,'Nana fails (Loud Watch).']]); eq(st.act.out, 'ended');
  st = play(T, [[1,'Nana calls a political action.'],[1,'Referendum terms \u2014 Cold Vote: Bob \u22123.'],[2, say('No block')],[5, say('No block')],[1, say('It resolves')],[2,'Bela plays Slow Hand: the referendum is cancelled.']]); eq([st.act.step, st.act.out], ['over','ended'], 'nothing passes, and no terms are paid');
});
test('\'the action continues as if unblocked\' is the same action at its new stealth: who declined to block is not asked again, the blocker cannot try again, and the announcement that is repeated is no second bleed [ANK 20190116]', () => {
  const f = [[1,'Nana hunts.'],[2, say('No block')],[5,'Eli blocks.'],[1,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.'],[1,{ k:'tally', mode:'combat' }],[1,'Nana strikes: combat ends.'],[1,{ k:'tally', mode:null, from:'combat' }],[1,'Nana burns 1 blood (Grey Mist): the action continues with +1 stealth, as if unblocked.'],[1,'Nana hunts.']], st = play(T5, f);
  eq(st.n, 1, 'one action'); eq(who(st, T5), 'block:5'); eq(st.act.no[2], true); eq(st.act.sv, 2); eq(st.act.failed.map(x => x.name), ['Eli']); ok(!st.act.again); eq(play(T2, [[1,'Nana bleeds for 1.'],[2,'Bela blocks.'],[1,'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.'],[1,'Nana burns 1 blood (Grey Mist): the action continues with +1 stealth, as if unblocked.'],[1,'Nana bleeds for 1.']]).act.again, undefined);
});
test('a blocker from outside the order fails: who had declined is not asked once more', () => {
  const st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('No block')],[4,'Dana attempts to block.'],[1,'Block: Stealth 1 vs Intercept 0 \u2014 block fails.']]); eq(st.act.step, 'open'); eq(who(st, T5), 'word:1');
});
test('two ready cards of one name: a second bleed under that name is not called a second bleed [rulebook:who-can-bleed]', () => {
  const b = tw => Object.assign({ k:'act', kind:'bleed', name:'Bone Drone', n:1 }, tw ? { twin:true } : {}); let st = play(T5, [[1,b(true)],[2, say('No block')],[1, say('It resolves')],[2, say('No reaction')],[1,b(true)]]); ok(!st.act.again); st = play(T5, [[1,b()],[2, say('No block')],[1, say('It resolves')],[2, say('No reaction')],[1,b()]]); eq(st.act.again, 'bleed');
});
test('a combat that a card begins after the action asks for no block; a vote that one sect casts is marked so', () => {
  const st = play(T5, [[1,"Nana fights Bob's Bela (Red Veil) \u2014 combat begins."]]); eq(who(st, T5), 'fight:1,2'); eq(play(T5, [[1,'Nana calls a political action.'],[1,'Old Rite \u2014 only Sabbat vampires cast votes in this referendum.']]).act.ref.only, 'Sabbat');
});
test('a card\'s own words for what its action asks, and the line they go out in: what demands() reads, termSays() writes and read() understands -- at the level the card is played at; a sentence with a condition of its own is left to the table', () => {
  const D = (t, at) => R.demands(t, at), back = (t, at) => D(t, at).map(x => { const l = 'Some Card \u2014 ' + R.termSays(x, "Bob's Bela") + '.', f = R.read(l); if (!f) throw new Error('read() does not know its own line: ' + l); return f.k === 'bar' ? 'bar:' + f.who : [f.t, f.who, f.no, f.n].filter(Boolean).join(':'); });
  const S = 'Only usable as the action is announced.\n[dom] Choose a younger vampire. The chosen vampire cannot block this action.\n[DOM] As above, but choose any vampire.'; eq(back(S, ['dom']), ['noBlock']); eq(back(S, ['DOM']), ['noBlock']); eq(D(S, ['dom'])[0].aim, true, 'its player names the vampire');
  const Q = '[mal] Choose a minion. The chosen minion cannot play reaction cards (including [REACTION] abilities of power cards) this action.\n[MAL] As [mal] above, and the chosen minion cannot block this action.'; eq(back(Q, ['mal']), ['noReact']); eq(back(Q, ['MAL']).sort(), ['noBlock','noReact']);
  const H = '[pot] or [pre] Minions must burn 1 blood or life to attempt to block this action.\n[POT] or [PRE] As above, and minions get -1 intercept.'; eq(back(H, ['pot','pre']), ['toll:minions:1']); eq(back(H, ['POT','PRE']), ['toll:minions:1','malus:minions:1']); eq(back('[OBL] +1 stealth, and minions without Oblivion [obl] must burn 1 blood to attempt to block (allies cannot burn blood).', ['OBL']), ['toll:minions:Oblivion:1']);
  eq(back('Reaction cards cost +1 blood or life.'), ['reactCost:1']); eq(D('[obl] Reaction cards cost +1 blood or life.\n[OBL] As above, and those cards are not replaced until the end of the action.', ['OBL'])[0].hold, true); eq(back('Choose a minion. The chosen minion cannot play reaction cards this action. The next reaction card played this action costs +1 blood or life.'), ['noReact'], 'a sentence of its own begins with a capital'); eq(back('As above, and the next reaction card played this action costs +1 blood or life.'), ['nextCost:1']);
  eq(back('+1 bleed, and non-mortal allies and vampires with capacity less than 5 cannot block this action.'), ['capMax:4']); eq(back('During this action, minions cannot unlock.'), ['noUnlock']); eq(back('Vampires cannot block this action. The acting vampire goes to torpor after resolving the action.'), ['bar:vampires']); eq(back('Allies get -1 intercept this action.'), ['malus:allies:1']);
  for (const t of ['Non-zombie allies cannot block this action.', 'Allies and younger vampires cannot block this action.', 'Vampires must burn 1 blood to attempt to block this Black Hand vampire.', 'Minions cannot unlock during their unlock phase.', 'The blocking minion gets -1 intercept.', 'The chosen vampire cannot block this action.']) eq(D(t).length, 0, t);
});

console.log('\nWhen a card may be played');
const M_ = (t, i) => { const L = R.modes(t); return R.moment(t, L[i === undefined ? L.length - 1 : i]); }, A_ = (t, now, i) => R.amiss(M_(t, i), Object.assign({ p:'modifier', me:1, T:T5, plays:[] }, now)), act_ = (list) => play(T5, list).act;
test('what a text says about the moment: the action it is for, at whom, as it is announced, in an attempt, after the blocks, at the polls, before and after a block is resolved', () => {
  const w = (t, k) => { const m = M_(t); return k.split(' ').map(x => m[x] === undefined ? '-' : m[x] === true ? x : JSON.stringify(m[x])).join(' '); };
  eq(w('Only usable during a bleed action. +1 bleed (limited).', 'kind limited'), '["bleed"] limited'); eq(w('Only usable during a bleed, hunt, or equip action.', 'kind'), '["bleed","hunt","equip"]'); eq(w('+1 stealth, not usable during a bleed action.', 'kind notKind'), '- ["bleed"]'); eq(w('Only usable as an action to recruit or employ a zombie is announced.', 'kind announced'), '["recruit","employ"] announced');
  eq(w('Only usable if a minion is bleeding you, after blocks are declined. Change the target of the bleed to another Methuselah.', 'kind dir declined blocked'), '["bleed"] "you" declined -'); eq(w('Only usable during an action directed at you (or a card you control).', 'kind dir'), '- "you"'); eq(w('Only usable on an undirected action as the action is announced.', 'undir announced'), 'undir announced'); eq(w('Reduce a bleed against you by 2.', 'kind dir red'), '["bleed"] "you" 2');
  eq(w('Only usable if this vampire is blocked, before block resolution.', 'blocked by after'), '"before" - -'); eq(w('Only usable if this vampire blocks an ally or younger vampire, before block resolution.', 'blocked by'), '"before" "me"'); eq(w('Only usable when this vampire successfully blocks an action.', 'blocked by'), '"success" "me"'); eq(w('Only usable by a locked vampire who has blocked, after block resolution. Unlock this vampire.', 'blocked by unlocks'), '"after" "me" unlocks');
  eq(w('Only usable during the polling step of a political action before votes and ballots are cast.', 'vote polling unvoted'), 'vote polling unvoted'); eq(w('Only usable after resolution of a political action whose referendum passed.', 'after vote'), '{"out":"any","ref":"passed"} -'); eq(w('Only usable after a combat resulting from a block.', 'after'), '{"out":"blocked","fight":true}'); eq(w('Play after resolving an action (successfully or not).', 'after'), '{"out":"any"}'); eq(w('Only usable if a bleed would be successful.', 'would after'), 'would -');
});
test('a level says its own moment: "As above, but usable ..." lifts the time of the level before, and nothing else of it; "Or play when ..." is a second moment; what nobody understands gives none', () => {
  const t = 'Requires a baron.\n[san] Only usable as a bleed action is announced. +1 bleed (limited).\n[SAN] As above, but usable any time before the action is resolved.'; eq([M_(t, 0).announced, M_(t, 1).announced, M_(t, 1).kind.join()], [true, undefined, 'bleed']);
  eq(M_('[dom] Only usable as the action is announced. Vampires cannot block.\n[DOM] As above, but usable if a minion is attempting to block.').attempt, true); eq(M_('Play when a monster is bleeding you, after blocks are declined. Lock this imbued. Or play when a monster plays an action card. Cancel it.').kind, undefined, 'the second moment cannot be seen: no reason at all');
  eq(M_('Only usable during a bleed action against you or during the polling step of a political action.').or.length, 2); eq(Object.keys(M_('Only usable when the moon is full.')).length, 0); eq(Object.keys(R.moment('Only usable during a bleed action.\n[dom] Only usable by the acting minion.\n[DOM] As above.', null)).join(), 'kind', 'no level named: what holds for all of them');
});
test('why it is not the moment, in a player\'s words -- and what is true of the whole table stands apart', () => {
  const T2 = 'Only usable if a minion is bleeding you, after blocks are declined.\nChange the target of the bleed to another Methuselah.', me2 = { p:'reaction', me:2 }; let r = A_(T2, me2); eq([r.join(), r.all], ['nobody is bleeding you', 'nobody is bleeding you']); eq(A_(T2, Object.assign({ a:act_([[1,'Nana hunts.']]) }, me2)).join(), 'nobody is bleeding you'); eq(A_(T2, Object.assign({ a:act_([[1,'Nana bleeds for 1.']]) }, me2)).length, 0, 'playing it declines the block');
  eq(A_(T2, Object.assign({ a:act_([[1,'Nana bleeds for 1.']]) }, me2, { p:'reaction', me:3 })).join(), 'nobody is bleeding you', 'it is Bob she bleeds'); eq(A_('+1 stealth.', { a:act_([[1,'Nana hunts.']]) }).join(), 'nobody is attempting to block', '[rulebook:stealth-and-intercept-resolution]'); const at = act_([[1,'Nana hunts.'],[2,'Bela blocks.']]); eq(A_('+1 stealth.', { a:at, need:'stealth' }).length, 0); eq(A_('+1 stealth.', { a:at, need:'intercept' }).join(), 'no more stealth is needed'); eq(A_('+1 stealth, even if stealth is not yet needed.', { a:act_([[1,'Nana hunts.']]) }).length, 0);
  eq(R.amiss(M_('Strike: combat ends.'), { p:'combat', fight:false }).all, 'there is no combat'); eq(A_('+1 bleed (limited).', { a:act_([[1,'Nana bleeds for 1.']]), limited:true }).all, 'this bleed has a limited bonus already'); const g = 'Only usable as the action is announced. Choose a minion.'; eq(A_(g, { a:act_([[1,'Nana hunts.']]) }).length, 0); eq(A_(g, { a:act_([[1,'Nana hunts.']]), regular:true }).length, 1, '[advanced:2.2] another modifier has been played');
});
test('behind the resolution: only what says so, and for the outcome it names; a wake too [LSJ 20091123]. A reason about the minion is not the table\'s', () => {
  const ok = act_([[1,'Nana hunts.'],[2, say('No block')],[5, say('No block')],[1, say('It resolves')]]), bl = act_([[1,'Nana hunts.'],[2,'Bela blocks.'],[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.'],[1,'Combat: 0 vs 0 damage dealt.']]); eq([ok.out, bl.out], ['success','blocked']);
  const s = 'Only usable after action resolution. Only usable if the action was successful.', b = 'Only usable after resolution of a blocked action.'; eq([A_(s, { a:ok }).length, A_(b, { a:bl }).length], [0, 0]); eq([A_(s, { a:bl }).join(), A_(b, { a:ok }).join(), A_('+1 stealth.', { a:ok }).join(), A_(s, { a:ok, late:true }).join()], ['the action was blocked','the action was not blocked','the action is over','that action is over']); eq(A_('This vampire wakes.', { a:ok, p:'reaction', me:2 }).length, 0);
  const v = (o) => Object.assign({ id:'w', name:'W', vampire:true, zone:'ready', blood:2, cap:5, clans:[], disc:[], as:[] }, o), y = 'Only usable if a younger vampire is acting.', h = act_([[1,'Nana hunts.']]), now = o => Object.assign({ p:'reaction', me:2, a:h, acting:v({ id:'n', cap:6 }), who:v() }, o); let r = A_(y, now()); eq([r.join(), r.all], ['the acting minion is not a younger vampire', undefined], 'younger than the one who plays it: another may'); eq(A_(y, now({ who:v({ cap:8 }) })).length, 0);
  eq(A_('Only usable if an ally is acting.', now()).all, 'the acting minion is not an ally'); eq(A_('Burn 3 blood to reduce a bleed against you by 1.', { p:'reaction', me:2, a:act_([[1,'Nana bleeds for 1.']]), who:v() }).join(), 'has 2 blood, it takes 3'); eq(A_('Only usable by a locked vampire. This vampire wakes.', now({ who:v({ vampire:false }) })).join(), 'is not a vampire'); r = A_('Only usable by a vampire. Burn the Edge to reduce a bleed against you by 1.', { p:'reaction', me:2, a:act_([[1,'Nana bleeds for 1.']]), who:v({ vampire:false }), edge:false }); eq([r.join('|'), r.all], ['you do not have the Edge|is not a vampire', 'you do not have the Edge'], 'what is true of the whole table stands first');
});
test('X is counted once it is known, and only what the text allows', () => { const f = (t, x) => { const m = R.filled(t, R.modes(t)[0], x); return [m.st, m.bl, m.votes, m.red, !!m.ask].map(n => n === undefined ? '' : n).join('/'); }; eq(f('+X bleed (limited). X must be 1, 2 or 3.', 2), '/2///false'); eq(f('[PRE] This vampire gets +2X+1 votes.', 3), '//7//false'); eq(f('Reduce a bleed against you by 2X+1.', 2), '///5/false'); eq(f('+X stealth.', null).slice(-4), 'true', 'not known yet'); eq(R.choices('+X bleed (limited). X must be 1, 2 or 3.'), [1,2,3]); eq(R.choices('+X bleed.'), null); });
test('a minion plays the same card once an action: known by its id, and also when the action is over [rulebook:reaction-cards]', () => {
  const p = (cid, who) => ({ k:'play', name:'Nana', cid, card:'Threats' }), st = play(T5, [[1,'Nana bleeds for 1.'],[1, p('n1')]]); eq([R.playedBefore(st.act, { name:'Nana', id:'n1' }, 'Threats'), R.playedBefore(st.act, { name:'Nana', id:'n2' }, 'Threats'), R.playedBefore(st.act, { name:'Nana' }, 'Threats')], [true, false, true]);
  const e = play(T5, [[2, say('No block')],[1, say('It resolves')],[2, say('Pass')],[1, { k:'play', name:'Nana', cid:'n1', card:'Drive' }]], st); eq(e.act.step, 'over'); eq(R.playedBefore(e.act, { name:'Nana', id:'n1' }, 'Drive'), true, 'a card for after the resolution is part of the action [advanced:2.3.1]');
});

console.log('\nThe trail the Stage shows');
test('the sub-step follows the action', () => {
  const at = (list, tl) => { const st = play(T5, list), t = R.trail(st.act, tl); return t.list[t.at]; };
  eq(at([[1,'Nana bleeds for 1.']]), 'Blocks'); eq(at([[1,'Nana bleeds for 1.'],[2, say('No block')]]), 'Reactions'); eq(at([[1,'Nana hunts.'],[2, say('No block')],[5, say('No block')]]), 'Resolve');
  eq(at([[1,'Nana calls a political action.'],[2, say('No block')],[5, say('No block')],[1, say('It resolves')]]), 'Terms');
  const f = [[1,'Nana hunts.'],[2,'Bela blocks.'],[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.']]; eq([0,3,4,5,6].map(ph => at(f, { mode:'combat', ph })), ['Range','Strikes','Damage','Press','Press']);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log('FAILED:\n - ' + failed.join('\n - ')); process.exit(1); }
