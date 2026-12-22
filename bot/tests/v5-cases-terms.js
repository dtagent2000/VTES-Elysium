'use strict';
/* The V5 card bench: the action terms and the answers to a block attempt (group 1). */
const { T, add, pv, IDLE, seat, card1, bloodOf, everOn, stakes, POWER, CATHARI } = require('../test-v5-cards.js');
const BL = pv({ disc: 'aus', exact: true, without: ['dom', 'pot'] });                       // a blocker with nothing to play
const two = (hand, V, blood, prey, o) => ({ acting: 1, seats: [seat('Hanna', 30, hand, [{ name: V, blood }], o), prey || seat('Viktor', 2, [], [{ name: BL, blood: 4 }]), IDLE], setup: stakes(3) });

{ const V = pv({ disc: 'obl', exact: true }), W = pv({ disc: 'OBL' });
  add('Stygian Shroud', '[obl] the blocking minion gets -1 intercept', two(['Stygian Shroud'], V, 4), [[1, /plays Stygian Shroud \(the blocking minion gets −1 intercept\): \+1 stealth\.$/]]);
  add('Stygian Shroud', '[OBL] 1 blood, the attempt fails', two(['Stygian Shroud'], W, 4), [[1, /plays Stygian Shroud: cancels the block attempt by Viktor — that minion cannot try again\.$/]],
    { not: [[1, /stealth\.$/]], check: r => bloodOf(r, 1, W) === 3 || 'blood ' + bloodOf(r, 1, W) + ', expected 3' }); }
{ const V = T.pickVampire({ disc: 'pot', exact: true, path: POWER, without: ['pre'] }) || T.pickVampire({ disc: 'pre', exact: true, path: POWER, without: ['pot'] }), W = T.pickVampire({ disc: 'PRE', path: POWER }) || T.pickVampire({ disc: 'POT', path: POWER });
  add('Dominant Personality', '[pot] the blocking minion gets -1 intercept', two(['Dominant Personality'], V, 4), [[1, /plays Dominant Personality \(the blocking minion gets −1 intercept\): \+1 stealth\.$/]]);
  add('Dominant Personality', '[PRE] the chosen vampire cannot block', two(['Dominant Personality'], W, 5), [[1, new RegExp("^Dominant Personality — Viktor's " + BL.replace(/[()]/g, '\\$&') + ' cannot block this action\\.$')]],
    { not: [[2, /attempts to block/]] }); }
{ const V = pv({ disc: 'pro', exact: true });
  add('Form of the Bat', '[pro] the blocking minion gets -1 intercept', two(['Form of the Bat'], V, 4), [[1, /plays Form of the Bat \(the blocking minion gets −1 intercept\): \+1 stealth\.$/]]); }
{ const A = pv({ disc: 'dom', exact: true, without: ['for', 'pre'] }), H = T.pickVampire({ disc: 'PRE', path: CATHARI }), h = T.pickVampire({ disc: 'pre', exact: true, path: CATHARI, without: ['for'] }) || T.pickVampire({ disc: 'for', exact: true, path: CATHARI, without: ['pre'] });
  const spec = (help, pool) => ({ acting: 1, seats: [seat('Hanna', 30, ['Hedonism'], [{ name: A, blood: 4 }, { name: help, blood: 4 }]), seat('Viktor', pool, [], [{ name: BL, blood: 4 }]), IDLE], setup: stakes(3) });
  add('Hedonism', '[PRE] another vampire cancels the attempt, both are locked', spec(H, 2), [[1, /plays Hedonism: cancels the block attempt by Viktor — .+ is locked and cannot try again\.$/]],
    { not: [[1, /fights/]], check: r => everOn(r, 2, BL, c => c.locked) || 'the blocker is not locked' });
  add('Hedonism', '[pre] and a combat between them after the action', spec(h, 2), [[1, /plays Hedonism: cancels the block attempt by Viktor/], [1, /fights Viktor's .+ \(Hedonism\) — combat begins\.$/], [2, /^Viktor combat — /]]); }
{ const V = T.pickVampire({ disc: 'PRE', path: POWER }) || T.pickVampire({ disc: 'POT', path: POWER }), v = T.pickVampire({ disc: 'pre', exact: true, path: POWER, without: ['pot'] }) || T.pickVampire({ disc: 'pot', exact: true, path: POWER, without: ['pre'] });
  add('Unthinkable Humiliation', '[pre] minions burn 1 blood or life to attempt', two(['Unthinkable Humiliation'], v, 5), [[1, /^Unthinkable Humiliation — minions burn 1 blood or life to attempt to block this action\.$/], [2, /burns 1 blood to attempt to block \(Unthinkable Humiliation\)/]],
    { not: [[1, /intercept this action/]] });
  add('Unthinkable Humiliation', '[PRE] and minions get -1 intercept', two(['Unthinkable Humiliation'], V, 5), [[1, /^Unthinkable Humiliation — minions burn 1 blood or life/], [1, /^Unthinkable Humiliation — minions get −1 intercept this action\.$/]]); }
{ const V = T.pickVampire({ disc: 'OBF', path: CATHARI }) || T.pickVampire({ disc: 'PRE', path: CATHARI }), v = T.pickVampire({ disc: 'pre', exact: true, path: CATHARI, without: ['obf'] }) || T.pickVampire({ disc: 'obf', exact: true, path: CATHARI, without: ['pre'] });
  add('Seeds of Terror', '[obf] minions burn 1 blood to attempt', two(['Seeds of Terror'], v, 5, seat('Viktor', 2, [], [{ name: BL, blood: 1 }])), [[1, /^Seeds of Terror — minions burn 1 blood to attempt to block this action\.$/]], { not: [[1, /cannot block this action/]] });
  add('Seeds of Terror', '[OBF] and a chosen vampire cannot block', two(['Seeds of Terror'], V, 5), [[1, /^Seeds of Terror — minions burn 1 blood/], [1, /^Seeds of Terror — Viktor's .+ cannot block this action\.$/]], { not: [[2, /attempts to block/]] });
  add('Seeds of Terror', 'a vampire with no blood cannot pay to attempt', two(['Seeds of Terror'], v, 5, seat('Viktor', 2, [], [{ name: BL, blood: 0 }])), [], { not: [[2, /attempts to block/]] }); }
{ const V = pv({ disc: 'dom', exact: true, minCap: 6 }), W = pv({ disc: 'DOM', minCap: 5 }), old = pv({ minCap: 10, without: ['aus', 'dom'] });
  add('Seduction', '[dom] a younger vampire cannot block', two(['Seduction', 'Conditioning'], V, 5), [[1, /^Seduction — Viktor's .+ cannot block this action\.$/]], { not: [[2, /attempts to block/]] });
  add('Seduction', '[dom] an older vampire is out of its reach', two(['Seduction', 'Conditioning'], V, 5, seat('Viktor', 2, [], [{ name: old, blood: 6 }])), [], { not: [[1, /^Seduction —/]] });
  add('Seduction', '[DOM] any vampire', two(['Seduction', 'Conditioning'], W, 5, seat('Viktor', 2, [], [{ name: old, blood: 6 }])), [[1, /^Seduction — Viktor's .+ cannot block this action\.$/]], { not: [[2, /attempts to block/]] }); }
{ const V = pv({ disc: 'DOM' }), G = pv({ disc: 'ani', without: ['dom'] });
  add('Guard Dogs', '[ani] a locked vampire unlocks to block a bleed at its player', two(['Conditioning'], V, 5, seat('Viktor', 2, ['Guard Dogs'], [{ name: G, blood: 4, locked: true }])), [[2, /Guard Dogs/]]);
  add('The Sleeping Mind', '[DOM] minions cannot unlock: Guard Dogs stays in hand', two(['The Sleeping Mind', 'Conditioning'], V, 5, seat('Viktor', 2, ['Guard Dogs'], [{ name: G, blood: 4, locked: true }])), [[1, /^The Sleeping Mind — minions cannot unlock this action\.$/]], { not: [[2, /Guard Dogs/]] }); }
{ const V = pv({ disc: 'OBL+dom' });   // superior Oblivion
  add('Consign to Oblivion', '[OBL] reaction cards cost +1 and are not replaced', Object.assign(two(['Consign to Oblivion', 'Conditioning'], V, 5, seat('Viktor', 6, ['Deflection'], [{ name: pv({ disc: 'dom', exact: true }), blood: 4 }])), { setup: bots => { bots[0]._annStakes = () => 9; } }),
    [[1, /^Consign to Oblivion — reaction cards cost \+1 blood or life this action and are not replaced until it ends\.$/]],
    { check: r => { const l = T.linesOf(r, 2, /Deflection/)[0]; return !l || T.linesOf(r, 2, /burns 1 more for Deflection \(Consign to Oblivion\)/).length > 0 || 'Deflection without its price'; } }); }
{ const V = pv({ disc: 'DOM', clan: 'Salubri' });
  add('Unleashing the Bestial Soul', '[DOM] a chosen minion plays no reaction cards', two(['Unleashing the Bestial Soul', 'Conditioning'], V, 5, seat('Viktor', 6, ['Deflection'], [{ name: pv({ disc: 'dom', exact: true }), blood: 4 }])),
    [[1, /^Unleashing the Bestial Soul — Viktor's .+ cannot play reaction cards this action\.$/], [1, /^Unleashing the Bestial Soul — the next reaction card this action costs \+1 blood or life\.$/]], { not: [[2, /plays .*Deflection/]] }); }
