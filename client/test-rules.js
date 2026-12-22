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
  eq(R.strike('Strike: 2R damage, with 1 optional maneuver each combat.'), { n:2, ranged:true, agg:false }); eq(R.strike('Strike: 1R aggravated damage.'), { n:1, ranged:true, agg:true });
  eq(R.strike('Strike: dodge, with an optional press.'), { dodge:true }); eq(R.strike('Strike: combat ends.'), { ends:true }); eq(R.strike('Strike, ranged: steal 2 blood or life (becoming blood).'), { steal:2, ranged:true });
  eq(R.strike('Strike: hand strike at +2 damage.'), { base:'strength', n:2, hand:true, agg:false }); eq(R.strike('Strike: strength+1 damage.'), { base:'strength', n:1, ranged:false, agg:false }); eq(R.strike('Unique.'), null);
});
test('noReplace(): when a card waits to be replaced [rulebook:drawing-cards]', () => { eq(R.noReplace('Only usable by a locked vampire. Do not replace until your next unlock phase.'), 'until your next unlock phase'); eq(R.noReplace('+1 stealth.'), null); });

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
test('[rulebook:effect] a bleed reduced to 0 is not successful', () => { const st = play(T5, [[1,'Nana bleeds for 1.'],[2, say('No block')],[1, say('It resolves')],[2,'Bela reduces the bleed by 2.'],[2, say('Pass')]]); eq([st.act.amt, st.act.out, st.act.why], [0,'lost','zero']); });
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
  eq(play(T5, [[1,'Nana bleeds for 1.'],[1,'Nana plays Spying Mission [OBF] \u2014 the bleed is unsuccessful and burns no pool.']]).act.out, 'lost');
  eq(who(play(T5, [[1,'Nana hunts.'],[2,'Bela blocks.'],[1,'Nana plays Elder Impersonation: cancels the block attempt by Bob \u2014 that minion cannot try again.']]),T5), 'block:2');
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
  st = play(T5, [[1,'Referendum fails \u2014 Kine Resources Contested: no effect.']], st); eq([st.act.step, st.act.out], ['over','lost']);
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

console.log('\nThe trail the Stage shows');
test('the sub-step follows the action', () => {
  const at = (list, tl) => { const st = play(T5, list), t = R.trail(st.act, tl); return t.list[t.at]; };
  eq(at([[1,'Nana bleeds for 1.']]), 'Blocks'); eq(at([[1,'Nana bleeds for 1.'],[2, say('No block')]]), 'Reactions'); eq(at([[1,'Nana hunts.'],[2, say('No block')],[5, say('No block')]]), 'Resolve');
  eq(at([[1,'Nana calls a political action.'],[2, say('No block')],[5, say('No block')],[1, say('It resolves')]]), 'Terms');
  const f = [[1,'Nana hunts.'],[2,'Bela blocks.'],[2,'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.']]; eq([0,3,4,5,6].map(ph => at(f, { mode:'combat', ph })), ['Range','Strikes','Damage','Press','Press']);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log('FAILED:\n - ' + failed.join('\n - ')); process.exit(1); }
