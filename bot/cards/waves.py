#!/usr/bin/env python3
"""cards/waves.py -- the waves of the joint pass (planning/SPEC-E-joint-pass.md, section 3): every card by how much tournament decks have played it.

Reads (from bot/): vtes.json (tools/setup.sh), twda.json (KRCG's v5 TWDA: tools/setup.sh --twda), the 18 V5 decks (deck-<key>.json), and zero-vtes's exported
definitions outside the repository for the count of lines (--zero DIR, default ~/zero-vtes).
Writes cards/waves.json { since, decks, library: { "1".."4": [KRCG ids] }, crypt: {...} }: wave 1 the cards of the V5 decks, 2 and 3 the next by play, 4 the other cards that
somebody has played since SINCE. A card in none of the lists has been in no such deck. Ids only: nothing of the archive's own is kept.

  python3 cards/waves.py            write the file and print what each wave holds
  python3 cards/waves.py --check    print only, exit 1 when the committed file differs in wave 1 (a deck has changed) or the inputs are missing"""
import os, sys, json, collections
HERE = os.path.dirname(os.path.abspath(__file__)); BOT = os.path.dirname(HERE); A = sys.argv[1:]
ZERO = A[A.index('--zero') + 1] if '--zero' in A else os.path.expanduser('~/zero-vtes')
SINCE = '2024-01-01'; ENDS = {'library': (125, 259), 'crypt': (58, 200)}      # where waves 2 and 3 end, counted from the cards outside the V5 decks: 90 % and 95 % of the library copies
DECKS = 'banuhaqim brujah gangrel hecata lasombra malkavian ministry nosferatu pathcaine pathcathari pathdeath pathpower ravnos salubri toreador tremere tzimisce ventrue'.split()
def load(p): return json.load(open(p, encoding='utf-8'))
def main():
    for f in ('vtes.json', 'twda.json'):
        if not os.path.exists(os.path.join(BOT, f)): print(f'waves.py: {f} is missing (bash tools/setup.sh --twda)'); return 1
    by, name, crypt = {}, {}, set()
    for c in load(BOT + '/vtes.json'):
        i = c['id']; name[i] = c.get('_name') or c.get('name')
        if any(t in ('Vampire', 'Imbued') for t in c.get('types') or []): crypt.add(i)
        for n in {c.get('name'), c.get('_name'), c.get('printed_name')} | set(c.get('name_variants') or []):
            if n: by.setdefault(n, i)
    v5 = [load(f'{BOT}/deck-{k}.json') for k in DECKS]; ours = {p: {by[c['name']] for d in v5 for c in d[p]} for p in ('library', 'crypt')}
    play = {'library': collections.Counter(), 'crypt': collections.Counter()}; decks = 0
    for d in load(BOT + '/twda.json').values():
        if ((d.get('event') or {}).get('date') or '') < SINCE: continue
        decks += 1
        for c in d['cards']: play['library' if c.get('kind') == 'Library' else 'crypt'][c['id']] += c['count']
    W = {}
    for part, (a, b) in ENDS.items():
        rest = [i for i, _ in sorted(((i, n) for i, n in play[part].items() if i not in ours[part]), key=lambda x: -x[1])]
        W[part] = {'1': sorted(ours[part]), '2': rest[:a], '3': rest[a:b], '4': rest[b:]}
    out = {'about': 'the waves of the joint pass (planning/SPEC-E-joint-pass.md, section 3): KRCG ids by how much tournament decks have played the card since `since`; 1 = the cards of the 18 V5 decks. A card in none of the lists has been in no such deck. Written by cards/waves.py', 'since': SINCE, 'decks': decks, **W}
    f = os.path.join(HERE, 'waves.json')
    if '--check' in A:
        was = load(f); same = all(was[p]['1'] == W[p]['1'] for p in W); print('waves.json: wave 1 is' + ('' if same else ' NOT') + ' the cards of the decks'); 
        if not same: return 1
    else: open(f, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False) + '\n')
    defs = load(ZERO + '/data/defs.json') if os.path.exists(ZERO + '/data/defs.json') else None
    for part in W:
        D = {x['card']['id']: (x['def'] or x.get('merged_def')) for x in defs[part]} if defs else {}; tot = sum(play[part].values()); acc = 0; print(f'{part}: {decks} decks since {SINCE}, {tot} copies')
        for w, ids in W[part].items():
            k = collections.Counter()
            for i in ids:
                d = D.get(i) or {}
                for key, nm in (('modes', 'play'), ('abilities', 'use'), ('riders', 'then'), ('printed', 'holds')): k[nm] += len(d.get(key) or [])
                k['holds'] += sum(1 for m in (d.get('modes') or []) + (d.get('abilities') or []) for e in m['effects'] if isinstance(e, dict) and 'Layer' in e)
            n = sum(play[part][i] for i in ids); acc += n; print(f'  wave {w}: {len(ids)} cards, {100*n/tot:.1f} % (sum {100*acc/tot:.1f}); lines {sum(k.values())} {dict(k)}')
    return 0
if __name__ == '__main__': sys.exit(main())
