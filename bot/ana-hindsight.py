#!/usr/bin/env python3
"""ana-hindsight.py v1.0.0 (22 Dec 2026, bot v0.7.0, RULINGS D-152) -- the two moments that decide a match, read backwards from the sim's traces.

  python3 ana-hindsight.py TRACE_DIR [TRACE_DIR ...]     (match-*.jsonl of elysium-bot-sim.js --trace; searched below each DIR)
  python3 ana-hindsight.py --self-test

THE LAST STAND: every own turn by the plan's `myTto` (how many of my predator's turns I last), and how many of them end in my oust before my
next unlock -- all of them, and those with an ANSWER in hand (a reaction that bounces or reduces a bleed). Two columns alike mean that the answers in
hand save nobody. Then the ousts by a bleed with an answer in hand and three or more Methuselahs alive, by deck, and what became of the body
that could have played it.
THE PREY IN REACH: how often a prey at 1..6 pool falls in my turn, by my ready vampires; the hunts of choice with the prey at 2 pool or less; the
bleeds that would have taken the prey out and were blocked with stealth in hand that beat the counter ("outstacked").
A reading, not a gate: it ends with 0. The rules it led to are the knobs lastStand and killTurn."""
import collections, glob, json, os, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
ZONES = [(0.5, '<= 0.5'), (1, '<= 1'), (1.5, '<= 1.5'), (2, '<= 2'), (3, '<= 3'), (1e9, '> 3')]
KEYS = ('"manifest"', '"hand"', '"plan"', '"snapshot"', '"ousted"', 'took-bleed', '"play"', 'block-made', '"blocked"', 'hunt-or-bleed', 'spend-stealth')

def answers():
    """the reactions that bounce or reduce a bleed, by name, from the card table"""
    L = json.load(open(os.path.join(HERE, 'elysium-cardfx.json'), encoding='utf-8'))['lib']
    return {n for n, e in L.items() if 'react' in (e.get('t') or []) and any((m.get('fx') or {}).get('bounce') or (m.get('fx') or {}).get('reduce') for m in e.get('modes') or [])}

def zone(x): return next(n for lim, n in ZONES if x <= lim)

def read(dirs, ans):
    R = dict(matches=0, turns=collections.defaultdict(lambda: [0, 0, 0, 0]), held=collections.defaultdict(collections.Counter), reach=collections.defaultdict(lambda: [0, 0]), hunts=0, lethal=0, outstacked=0)
    for f in sorted({p for d in dirs for p in glob.glob(os.path.join(d, '**', 'match-*.jsonl'), recursive=True)}):
        R['matches'] += 1; deck, seat, out = {}, {}, set(); S = collections.defaultdict(lambda: dict(hand=[], home=0, pend=None, blocks=[], bounced=0, ctx={}, pool=None, stack=None, acting=False)); cur = None
        def close(c):
            if c and 1 <= (c['pp'] or 0) <= 6 and c['ready']: k = (c['pp'], min(4, c['ready'])); R['reach'][k][0] += 1; R['reach'][k][1] += c['kill']
        for l in open(f, encoding='utf-8'):
            if not any(k in l for k in KEYS): continue
            r = json.loads(l); b, t, d = r.get('bot'), r.get('type'), r.get('data') or {}
            if t == 'manifest': deck[b] = d.get('deck') or '?'; seat[int(b[1:b.index('-')])] = b; continue
            if b not in deck: continue
            s = S[b]; live = len(deck) - len(out)
            if isinstance(d.get('pool'), (int, float)): s['pool'] = d['pool']
            if t == 'decide':
                if d.get('hand') is not None: s['hand'] = d['hand']
                q, o = d.get('q'), d.get('out') or {}
                if q == 'block-as-target': s['ctx'] = d.get('ctx') or {}
                elif q == 'action': s['stack'] = None
                elif q == 'spend-stealth': s['stack'] = (o.get('tag'), (d.get('ctx') or {}).get('stakes') or 0)
                elif q == 'hunt-or-bleed' and o.get('hunt') and cur and cur['b'] == b and (cur['pp'] or 9) <= 2: R['hunts'] += 1
            elif t == 'snapshot' and d.get('tag') == 'unlock': s['blocks'], s['bounced'] = [], 0
            elif t == 'plan':
                s['home'] = d.get('home') or 0
                if d.get('tag') != 'unlock': continue
                if s['pend']: z = R['turns'][s['pend'][0]]; z[0] += 1; z[2] += s['pend'][1]
                rd = d.get('reads') or {}; h = 1 if any(c in ans for c in s['hand']) else 0; s['pend'] = (zone(rd['myTto']), h) if live > 2 and rd.get('myTto') is not None else None
                if not cur or cur['b'] != b or cur['turn'] != d.get('turn'): close(cur); cur = dict(b=b, turn=d.get('turn'), pp=rd.get('preyPool'), ready=rd.get('ready') or 0, prey=(d.get('target') or {}).get('seat'), kill=0)
            elif t == 'block-made': s['blocks'].append('a bleed' if s['ctx'].get('isBleed') else 'another action')
            elif t == 'play' and d.get('card') in ans: s['bounced'] += 1
            elif t == 'blocked' and (d.get('n') or 0) > 0 and not d.get('kind') and d.get('card') != 'hunt' and cur and cur['b'] == b:
                p = S[seat.get(cur['prey'])]['pool'] if seat.get(cur['prey']) else None
                if p and 0 < p <= max(d['n'], (s['stack'] or (0, 0))[1]): R['lethal'] += 1; R['outstacked'] += 1 if s['stack'] and s['stack'][0] == 'outstacked' else 0
            elif t == 'took-bleed' and s['pool'] is not None and s['pool'] <= 0 and live > 2 and any(c in ans for c in s['hand']):
                H = R['held'][deck[b]]; H['all'] += 1
                H['bounced once already' if s['bounced'] else 'a body home, it blocked ' + s['blocks'][-1] if s['home'] and s['blocks'] else 'a body home' if s['home'] else 'nobody home, one blocked ' + s['blocks'][-1] if s['blocks'] else 'nobody home'] += 1
            elif t == 'ousted':
                out.add(b)
                if s['pend']: z = R['turns'][s['pend'][0]]; z[0] += 1; z[1] += 1; z[2] += s['pend'][1]; z[3] += s['pend'][1]; s['pend'] = None
                if cur and seat.get(cur['prey']) == b and cur['b'] != b: cur['kill'] = 1
        close(cur); [R['held'][k] for k in deck.values()]; R.setdefault('seats', collections.Counter()).update(deck.values())
    return R

def show(R):
    P = lambda a, b: '%4.0f %%' % (100 * a / b) if b else '   -  '
    L = ['%d matches' % R['matches'], '', '## The last stand: turns that end in my oust before my next unlock (three or more alive)', 'my predator needs | turns | out | with an answer in hand | out']
    for _, z in ZONES:
        a = R['turns'][z]; L.append('%-7s turns     | %5d | %s | %5d | %s' % (z, a[0], P(a[1], a[0]), a[2], P(a[3], a[2])))
    n = sum(h['all'] for h in R['held'].values()); L += ['', '## Out by a bleed with an answer in hand: %d (%.2f a match)' % (n, n / max(1, R['matches']))]
    for k, h in sorted(R['held'].items(), key=lambda x: -x[1]['all'] / max(1, R['seats'][x[0]])):
        if h['all']: L.append('%-12s %.2f a match: %s' % (k, h['all'] / R['seats'][k], ', '.join('%s %d' % x for x in h.most_common() if x[0] != 'all')))
    L += ['', '## The prey in reach: how often it falls in my turn, by my ready vampires', 'its pool |     1 |     2 |     3 |    4+ (turns)']
    for p in range(1, 7): L.append('%8d | %s' % (p, ' | '.join('%s (%d)' % (P(R['reach'][(p, k)][1], R['reach'][(p, k)][0]), R['reach'][(p, k)][0]) for k in (1, 2, 3, 4))))
    L += ['hunts of choice with the prey at 2 pool or less: %d' % R['hunts'], 'blocked bleeds that would have taken it out: %d, of them with stealth in hand that beat the counter: %d' % (R['lethal'], R['outstacked'])]
    return '\n'.join(L)

def self_test():
    ans = answers(); assert 'Deflection' in ans and 'Telepathic Misdirection' in ans and 'Blood Doll' not in ans, 'answers'
    A, B, C = 'B1-x', 'B2-y', 'B3-z'; row = lambda b, t, d: json.dumps({'bot': b, 'type': t, 'data': d})
    plan = lambda turn, tto, pp, prey, home=0: {'tag': 'unlock', 'turn': turn, 'home': home, 'target': {'seat': prey}, 'reads': {'myTto': tto, 'preyPool': pp, 'ready': 3}}
    rows = [row(b, 'manifest', {'deck': b[3:]}) for b in (A, B, C)] + [
        row(B, 'decide', {'q': 'action', 'hand': ['Deflection'], 'pool': 2, 'out': {}}), row(B, 'plan', plan(5, 0.4, 9, 3)),
        row(A, 'plan', plan(5, 4, 2, 2)), row(A, 'decide', {'q': 'hunt-or-bleed', 'out': {'hunt': True}}), row(A, 'decide', {'q': 'spend-stealth', 'ctx': {'stakes': 2}, 'out': {'tag': 'outstacked'}}), row(A, 'blocked', {'vamp': 'V', 'n': 2}),
        row(B, 'took-bleed', {'n': 2, 'pool': 0}), row(B, 'ousted', {}), row(C, 'plan', plan(5, 9, 20, 1))]
    with tempfile.TemporaryDirectory() as d:
        open(os.path.join(d, 'match-0001.jsonl'), 'w').write('\n'.join(rows) + '\n'); R = read([d], ans)
    got = (R['matches'], R['turns']['<= 0.5'], dict(R['held']['y']), R['reach'][(2, 3)], R['hunts'], R['lethal'], R['outstacked'])
    assert got == (1, [1, 1, 1, 1], {'all': 1, 'nobody home': 1}, [1, 1], 1, 1, 1), got
    assert 'nobody home 1' in show(R); print('ana-hindsight self-test: ok')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['--self-test']: self_test()
    elif not a or a[0].startswith('-'): sys.exit(__doc__)
    else: print(show(read(a, answers())))
