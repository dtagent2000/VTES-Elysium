'use strict';
/* v5-cases-table.js v1.0.0 (22 Dec 2026, bot v0.7.2) -- what the table itself does between bots, whatever the card: every action is heard by the
   seats that may block it, what an action does comes as it resolves, and two vampires who claim one city have no title (test-v5-cards.js). */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf } = require('../test-v5-cards.js');
const blocks = st => bots => { const b = bots[st - 1], d = b._decide.bind(b); b._decide = (q, c) => q === 'block-as-target' ? { block: true, bounce: false, why: 'the case' } : d(q, c); };
const both = (...f) => (bots, h) => f.forEach(x => x(bots, h)), at = (r, st, re) => r.lines.findIndex(l => l.seat === st && re.test(l.txt));
const BL = pv({ disc: 'for', minCap: 5, without: ['ani', 'pro', 'obf', 'cel', 'dom', 'aus'] });

/* a recruit that asks for no Discipline: 'VAMP recruits CARD [].' */
{ const G = pv({ clan: 'Gangrel', minCap: 5 }), B1 = pv({ clan: 'Brujah', minCap: 5 });
  const spec = (card, v) => ({ acting: 1, seats: [seat('Hanna', 30, [card], [{ name: v, blood: 5 }]), seat('Viktor', 30, [], [{ name: BL, blood: 5 }], { board: [{ name: 'Raven Spy', on: BL }] }), IDLE], setup: blocks(2) });
  add('Double Deuce', 'the prey may block its recruit', spec('Double Deuce', G), [[1, /recruits Double Deuce \[\]\.$/], [2, /attempts to block/], [1, /block succeeds\.$/]], { not: [[1, /Double Deuce enters play/]] });
  add('47th Street Royals', 'the prey may block its recruit', spec('47th Street Royals', B1), [[1, /recruits 47th Street Royals \[\]\.$/], [2, /attempts to block/], [1, /block succeeds\.$/]], { not: [[1, /47th Street Royals enters? play/]] }); }

/* a retainer that comes by a card's effect: no action, so nobody is asked and nobody answers */
{ const A = T.pickVampire({ sect: 'Anarch', disc: 'ani', minCap: 5 });
  if(A) add('Piper', 'the retainer it brings is no action: nobody answers it', { acting: 1, seats: [seat('Hanna', 30, ['Piper', 'Raven Spy'], [{ name: A, blood: 5 }]), seat('Viktor', 30, [], [{ name: BL, blood: 5 }]), IDLE] },
    [[1, /employs Raven Spy \(Piper: not an action, cannot be blocked\)\.$/]],
    { check: r => { const i = at(r, 1, /employs Raven Spy/), j = r.lines.findIndex((l, k) => k > i && /^Phase: Minion/.test(l.txt)), L = r.lines.slice(i + 1, j < 0 ? undefined : j).filter(l => l.seat !== 1); return !L.length || 'answered by ' + L.map(l => l.who + ': ' + l.txt).join(' | '); } }); }

/* the rescue of another Methuselah's vampire is directed at it: asked first, done as it resolves */
{ const R = pv({ disc: 'ANI', minCap: 6 }), V = pv({ disc: 'pot', minCap: 5, without: ['ani'] }), famed = bots => { bots.forEach(b => { b._famedSeen = {}; b._famedSeen[V] = true; }); bots[1]._famedMine = new Set([V]); };
  const spec = f => ({ acting: 1, seats: [seat('Hanna', 30, ['Deep Song'], [{ name: R, blood: 6 }]), seat('Viktor', 30, [], [{ name: V, blood: 2, torpor: true }, { name: BL, blood: 6 }]), IDLE], setup: f });
  add('Fame', 'a famed vampire that is rescued rises as the action resolves', spec(famed), [[1, /rescues Viktor.s .+ from torpor/], [2, /is rescued \(pays 2\)/]],
    { check: r => (at(r, 1, /^It resolves/) < at(r, 2, /is rescued/) && (card1(r, 2, V) || {}).zone === 'ready') || 'it rose before the action resolved, or not at all' });
  add('Fame', 'its owner may block the rescue', spec(both(famed, blocks(2))), [[1, /rescues Viktor.s .+ from torpor/], [2, /attempts to block/], [1, /block succeeds\.$/]],
    { not: [[2, /is rescued/]], check: r => (card1(r, 2, V) || {}).zone === 'torpor' || 'it left torpor' });
  const person = bots => { bots.forEach(b => b.players.forEach(p => { if(p.name === 'Viktor') p.bot = false; })); bots[1]._caResolve = () => {}; };
  add('Fame', 'a person whose vampire is rescued is told to move it', spec(both(famed, person)), [[1, /rescues Viktor.s .+ from torpor/], [1, /^It resolves/], [1, /^Viktor: .+ is rescued \u2014 move it to your ready region and burn 2 blood from it\.$/]]); }

/* a rush nobody blocks, at a person's pace: the counter carries what both sides do, though the acting side closes the block's after the other began to fight */
{ const R = pv({ disc: 'pot', minCap: 6, without: ['ani'] }), rushes = bots => { bots.forEach(x => { x.o.paceMs = 900; }); const b = bots[0], f = b._rushScore.bind(b); b._rushScore = (a, c) => f(a, c) + 200; const w = bots[1], d = w._decide.bind(w); w._decide = (q, c) => q === 'block-as-target' ? { block: false, bounce: false, why: 'the case' } : d(q, c); };
  add('Frontal Assault', 'the rushed vampire\u2019s strike is on the counter too', { acting: 1, seats: [seat('Hanna', 30, [], [{ name: R, blood: 6 }], { board: [{ name: 'Frontal Assault' }] }), seat('Viktor', 30, [], [{ name: BL, blood: 6 }]), IDLE], setup: rushes }, [[1, /enters combat with Viktor's /], [2, /strikes \(hands\) for \d\.$/]],
    { check: r => { const hit = st => r.tallies.some(t => t.seat === st && t.mode === 'combat' && ((t.a | 0) + (t.b | 0)) > 0); return (hit(1) && hit(2)) || 'on the counter: ' + JSON.stringify(r.tallies.filter(t => t.mode === 'combat').map(t => [t.seat, t.a, t.b])); } }); }

/* contested titles [rulebook:advanced-rules-contested-titles]: Donny Kowalczyk is prince, Elisha Tucker baron and Damian archbishop of Pittsburgh */
{ const D = 'Donny Kowalczyk (G6)', E = 'Elisha Tucker (G6)', A = 'Damian (G6)', told = (r, st, n) => ((card1(r, st, n) || {}).counters || []).join();
  const wants = bots => bots.forEach(b => { b.deck = Object.assign({}, b.deck, { library: [{ name: 'Kine Resources Contested', qty: 4 }] }); }), dull = bots => bots.forEach(b => { b.deck = Object.assign({}, b.deck, { library: [{ name: 'Dodge', qty: 4 }] }); });
  const spec = (d, e, o, extra) => Object.assign({ acting: 1, capMs: 900000, seats: [seat('Hanna', 30, ['Kine Resources Contested'], [Object.assign({ name: D }, d)]), seat('Viktor', 30, [], [Object.assign({ name: E }, e)]), IDLE], setup: wants }, o || {}, extra || {});
  add(D, 'the prince and the baron of one city contest the title: no votes for either', spec({ blood: 6 }, { blood: 4 }), [[1, /contest the title of Pittsburgh: none of them has it\.$/], [1, /^Hanna casts 1 vote for\.$/]],
    { not: [[1, /casts 3 votes/], [2, /casts/]] });
  add(D, '1 blood in the unlock phase keeps the contest up, and the last one has the title again in its next one', spec({ blood: 6 }, { blood: 4 }, { turns: [1, 2, 3, 1] }),
    [[1, /burns 1 blood to contest the title \(now 5\)/], [2, /^Elisha Tucker \(G6\) yields the title\.$/], [1, /has the title again/]],
    { check: r => (at(r, 2, /yields the title/) < at(r, 1, /has the title again/) && told(r, 1, D) === '' && told(r, 2, E) === 'Title yielded' && bloodOf(r, 2, E) === 4) || told(r, 1, D) + ' / ' + told(r, 2, E) });
  add(D, 'a contested title is not back before that unlock phase', spec({ blood: 6 }, { blood: 4 }, { turns: [1, 2] }), [[2, /yields the title/]], { not: [[1, /has the title again/]], check: r => told(r, 1, D) === 'Title contested' || told(r, 1, D) });
  add(E, 'a vampire in torpor must yield', spec({ blood: 3 }, { blood: 7, torpor: true }, { turns: [1, 2] }), [[2, /^Elisha Tucker \(G6\) yields the title\.$/]], { not: [[2, /to contest the title/]] });
  add(A, 'an archbishop claims the same title', { acting: 1, seats: [seat('Hanna', 30, [], [{ name: A, blood: 6 }]), seat('Viktor', 30, [], [{ name: E, blood: 4 }]), IDLE], setup: wants }, [[1, /contest the title of Pittsburgh/], [1, /burns 1 blood to contest/]]);
  add(D, 'a deck with no use for a title pays no blood for it', spec({ blood: 6 }, { blood: 4 }, { setup: dull }), [[1, /^Donny Kowalczyk \(G6\) yields the title\.$/]], { not: [[1, /to contest the title/]] });
  add(D, 'another city is another title', { acting: 1, seats: [seat('Hanna', 30, ['Kine Resources Contested'], [{ name: D, blood: 6 }]), seat('Viktor', 30, [], [{ name: crypt2(D), blood: 4 }]), IDLE], setup: wants }, [[1, /^Hanna casts 3 votes for\.$/]], { not: [[1, /contest the title/]] }); }
function crypt2(d){ return Object.keys(FX.crypt).sort().find(k => FX.crypt[k].city && FX.crypt[k].city !== FX.crypt[d].city && FX.crypt[k].title === 'Baron' && !FX.crypt[k].fx); }
