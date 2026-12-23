'use strict';
/* v5-cases-rules.js v1.0.0 (23 Dec 2026, bot v0.7.3) -- rules the table play got wrong whatever the card: two minions of one name, a steal from an ally,
   the order of two blocks, a stealth below 0 (test-v5-cards.js). */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf } = require('../test-v5-cards.js');
const both = (...f) => (bots, h) => f.forEach(x => x(bots, h)), at = (r, st, re) => r.lines.findIndex(l => l.seat === st && re.test(l.txt)), q = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocks = (...sts) => bots => sts.forEach(st => { const b = bots[st - 1], d = b._decide.bind(b); b._decide = (k, c) => k === 'block-as-target' ? { block: true, bounce: false, why: 'the case' } : d(k, c); });
const BL = pv({ disc: 'for', minCap: 5, without: ['ani', 'pro', 'obf', 'cel', 'dom', 'aus'] });

/* ---- two minions of one name [register 11.21]: neither the Childe of the Revolution nor most allies are unique ---- */
const CR = 'Childe of the Revolution', childe = (st, o) => bots => { const b = bots[st - 1]; b.board.push(Object.assign({ id: b.gid(), name: CR, kind: 'crypt', zone: 'ready', faceDown: false, locked: false, blood: 1, cap: 1, x: 60, y: 60, born: { clan: 'Tremere', sect: 'Anarch' }, attached: [] }, o || {})); };
{ add(CR, 'its namesake lies in torpor: the ready one acts, is blocked, and fights', { acting: 1, seats: [seat('Hanna', 30, [], []), seat('Viktor', 30, [], [{ name: BL, blood: 6 }]), IDLE], setup: both(childe(1), childe(1, { zone: 'torpor', blood: 0 }), blocks(2)) },
    [[1, /^Childe of the Revolution bleeds for 1\.$/], [2, /attempts to block/], [1, /block succeeds\.$/], [1, /^Childe of the Revolution strikes/], [2, new RegExp('^' + q(BL) + ' strikes')]]); }

/* ---- a steal takes what is there [rulebook:steal-blood; RTR 20010711]: an ally holds its life ---- */
{ const TH = pv({ disc: 'THA', minCap: 6, without: ['for', 'cel', 'ani', 'pot', 'obf'] }), steal = (what, life, want, check) => add('Theft of Vitae', what, { acting: 1, seats: [seat('Hanna', 30, ['Theft of Vitae'], [{ name: TH, blood: 3 }]), seat('Viktor', 30, [], [], { board: [{ name: 'Underbridge Stray', blood: life }] }), IDLE], setup: blocks(2) }, [[2, /^Underbridge Stray attempts to block/], [1, /strikes: steals 2 blood\.$/]].concat(want || []), { check });
  const fist = r => ((r.lines.map(l => /^Underbridge Stray strikes \(hands\) for (\d)\.$/.exec(l.txt)).filter(Boolean)[0] || [])[1] | 0);
  add(CR, 'a thief reads the blood of the one it fights, not of its namesake in torpor', { acting: 1, seats: [seat('Hanna', 30, ['Theft of Vitae'], [{ name: TH, blood: 3 }]), seat('Viktor', 30, [], []), IDLE], setup: both(childe(2, { blood: 2 }), childe(2, { zone: 'torpor', blood: 0 }), blocks(2)) }, [[2, /^Childe of the Revolution attempts to block/], [1, /strikes: steals 2 blood\.$/]]);
  add(CR, 'of three ready ones the thief reads the one that the combat\'s counter names', { acting: 1, seats: [seat('Hanna', 30, ['Theft of Vitae'], [{ name: TH, blood: 3 }]), seat('Viktor', 30, [], []), IDLE], setup: both(childe(2, { blood: 0 }), childe(2, { blood: 2 }), childe(2, { blood: 0 }), blocks(2)) }, [[2, /^Childe of the Revolution attempts to block/], [1, /strikes: steals 2 blood\.$/]]);
  steal('[THA] at an ally with 1 life moves 1', 1, [], r => bloodOf(r, 1, TH) === 3 + 1 - fist(r) || 'blood ' + bloodOf(r, 1, TH) + ' (3, + 1 stolen, - ' + fist(r) + ')'); }

/* ---- a bleed is its target's to block first [register 11.20]: a seat that a card lets block it waits for the target's word [advanced:3.3.2; ANK 20200607; LSJ 20100507],
   and one attempt stands at a time [rulebook:detailed-course-of-an-action] ---- */
{ const ES = "Eagle's Sight", A = pv({ disc: 'AUS', minCap: 6, without: ['dom', 'obf'] }), X = pv({ disc: 'dom', exact: true, minCap: 4, without: ['obf', 'aus', 'pot', 'cel'] }), O = Object.keys(FX.crypt).sort().find(n => { const d = FX.crypt[n].disc || {}, a = d.all || []; return a.includes('dom') && a.includes('obf') && !a.includes('pot') && !a.includes('cel') && !FX.crypt[n].fx && FX.crypt[n].cap >= 5; });
  const four = (v, hand, target, setup, maria) => ({ acting: 1, seats: [seat('Hanna', 20, ['Govern the Unaligned'].concat(hand), [{ name: v, blood: 5 }]), seat('Viktor', 3, [], target), seat('Lisa', 20, [], []), seat('Maria', 20, [ES], [{ name: A, blood: 5 }], maria)], setup });
  const T1 = [{ name: BL, blood: 5 }], says = (r, st, re) => at(r, st, re), sight = /plays Eagle's Sight \[AUS\]/, person = bots => bots.forEach(b => b.players.forEach(p => { if(p.name === 'Viktor') p.bot = false; }));
  add(ES, '[AUS] waits until the target has declined', four(X, [], []), [[2, /^Pass$/], [4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]], { check: r => says(r, 2, /^Pass$/) < says(r, 4, sight) || 'played before the target\'s word' });
  add(ES, '[AUS] stays in hand when the target blocks, and one minion fights', four(X, [], T1, blocks(2)), [[2, /attempts to block\.$/], [1, /block succeeds\.$/], [2, / strikes \(/]], { not: [[4, sight], [4, / strikes \(/]], check: r => r.seats[3].hand === 1 || (r.seats[3].hand || []).length === 1 || 'hand ' + JSON.stringify(r.seats[3].hand) });
  add(ES, '[AUS] comes when the target\'s own attempt has failed and it says so', four(O, ['Swallowed by the Night'], T1, blocks(2), { board: [{ name: 'Sport Bike', on: A }] }), [[2, /attempts to block\.$/], [1, /block fails\.$/], [2, /^Pass$/], [4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]], { check: r => says(r, 1, /block fails/) < says(r, 4, sight) || 'played while the target\'s attempt stood' });
  add(ES, '[AUS] a person\'s word counts too', four(X, [], [], person), [[4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]], { check: r => says(r, 2, /^Pass$/) < says(r, 4, sight) || 'played before the person\'s word' });
  const paced = bots => bots.forEach(b => { b.o.paceMs = 3100; });
  add(ES, '[AUS] at a person\'s pace too: at once on the target\'s word', four(X, [], [], paced), [[2, /^Pass$/], [4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]], { check: r => says(r, 2, /^Pass$/) < says(r, 4, sight) || 'played before the target\'s word' });
  const behind = ms => bots => { const b = bots[3], f = b.send.bind(b); let on = false; b.send = o => { if(o && o.t === 'log' && /Eagle's Sight/.test(o.html)) on = true; if(on) setTimeout(() => f(o), ms); else f(o); }; };   // its lines reach the table late, in their order
  add(ES, '[AUS] a line that comes late is taken up all the same, and its minion fights', four(X, [], [], behind(400)), [[2, /^Pass$/], [4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]]);
  add(ES, '[AUS] ... after a person\'s word too, where no question on the total gives it time', four(X, [], [], both(person, paced, behind(400))), [[4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]], { not: [[1, /^It resolves$/]] });
  add(ES, '[AUS] ... and before the acting minion\'s next modifier', four(X, ['Conditioning'], [], both(paced, behind(400))), [[4, sight], [1, /block succeeds\.$/], [4, / strikes \(/]], { not: [[1, /adds \+\d bleed/]] });
  const early = bots => { const b = bots[3], f = b._onLog.bind(b); b._onLog = (who, h) => { f(who, h); if(/ bleeds for \d/.test(String(h).replace(/<[^>]+>/g, '')) && b.hand.includes(ES)) b._v5EagleLook('Hanna', X, 3, null); }; };
  add(ES, 'an attempt that is not taken up is told to its bot too: one minion fights', four(X, [], T1, both(blocks(2), early)), [[1, /resigns the attempt to block \(one block attempt at a time\)\.$/], [1, /block succeeds\.$/]], { check: r => { const n = [2, 4].filter(st => r.lines.some(l => l.seat === st && / strikes \(/.test(l.txt))); return n.length === 1 || 'fighting for the block: seats ' + n.join(); } }); }

/* ---- a stealth below 0 [rulebook:stealth-and-intercept-resolution; register 8.11]: whoever may block it reaches it ---- */
{ const M = pv({ clan: 'Ministry', minCap: 5 }), CX = 'Codex of the Edenic Groundskeepers';
  add(CX, 'the target reads a stealth below 0 as it stands, and blocks with a minion that has nothing to block with', { acting: 1, seats: [seat('Hanna', 30, [], [{ name: M, blood: 4 }], { board: [{ name: CX, on: M }] }), seat('Viktor', 20, [], [{ name: BL, blood: 5 }]), IDLE] },
    [[1, / bleeds for \d\.$/], [2, /attempts to block\.$/], [1, /^Block: Stealth -2 vs Intercept 0 \u2014 block succeeds\.$/]]); }

/* ---- an equipment that gives its bearer nothing [register 1.6]: 'The bearer with Auspex [aus] gets +1 intercept' is no requirement, and no gain without it ---- */
{ const BC = 'Bowl of Convergence', RC = 'Rosalina Cortez (G6)', Au = pv({ disc: 'aus', minCap: 4, without: ['pot', 'cel', 'ani'] }), hold = (v, hand, deck) => ({ acting: 1, seats: [seat('Hanna', 30, hand, [{ name: v, blood: 3 }], { knobs: { deckName: 'nosferatu' } }), seat('Viktor', 30, [], []), IDLE],   // a deck that puts its permanents first
    setup: bots => { if(deck) bots[0].deck = Object.assign({}, bots[0].deck, { library: deck.map(name => ({ name, qty: 1 })) }); } });
  add(BC, 'a vampire with Auspex takes it', hold(Au, [BC]), [[1, /equips Bowl of Convergence\.$/]]);
  add(BC, 'one without Auspex leaves it', hold(RC, [BC]), [], { not: [[1, /equips Bowl of Convergence/]] });
  add('Magic of the Smith', 'does not fetch the Bowl for a vampire without Auspex', hold(RC, ['Magic of the Smith'], [BC, 'Magic of the Smith']), [], { not: [[1, /(?:fetches|equips) Bowl of Convergence/]] });
  add('Magic of the Smith', '... and fetches it for one with it', hold('Aisling Sturbridge (G2)', ['Magic of the Smith'], [BC, 'Magic of the Smith']), [[1, /Bowl of Convergence/]]); }
