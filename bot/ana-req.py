#!/usr/bin/env python3
# ana-req.py <serie>... | --self-test -- the requirement audit (v1.3.0, 25 Dec 2026: a level that a card in play gives its bearer counts, a Discipline master's; v1.2.1: what is played as a round ends comes from its line; v1.2.0: Flight has no levels, a mode's own requirement, a trait the
# card file has ('Requires a Black Hand vampire'), and a level that the library closes (`no`) is played by nobody; RULINGS D-150): every card a vampire
# played -- a `play` row's (modifiers, reactions, combat cards) and an action's (`through`, `blocked`: action and political cards, an
# equipment, a retainer, an ally) -- against that vampire: a discipline level one of the card's modes asks (the levels from
# elysium-cardfx.json), the clan, the sect ('Requires an Anarch' too), the Path, the title (printed, or taken in play: the `title` rows),
# who may call it (`by`) and the least capacity. Masters are the Methuselah's and are not read here. A card another minion of the bot
# plays for the one the row names (Cloak the Gathering, Organized Resistance) is asked of the bot's ready vampires. An ally's or a
# retainer's row is counted, not judged. Exit 1 on a fault.
import json, glob, sys, re, os, collections
HERE = os.path.dirname(os.path.abspath(__file__))
HELP = {'stealthOther', 'helperCancel', 'interceptBy', 'helperPrevent', 'allyPump', 'wakeAlly'}   # the effect keys of a card played for another minion
bare = lambda n: re.sub(r' \(G[0-9A-Z]+\)$', '', n or '')
low = lambda s: str(s or '').strip().lower()

def levels(c):                     # the levels that this card gives the minion it lies on: 'This vampire gets +1 level of Presence'
    return [(low(x), e['n'] if isinstance(e.get('n'), int) else 1) for l in c.get('lines') or [] if l.get('on') == 'holds' for e in l.get('fx') or [] if isinstance(e, dict) and e.get('do') == 'level' and e.get('to') == 'bearer' for x in (e['of'] if isinstance(e.get('of'), list) else [e.get('of')]) if isinstance(x, str)]

def load(path=None):
    fx = json.load(open(path or os.path.join(HERE, 'elysium-cardfx.json')))
    try: words = {k: [low(w) for w in c.get('words') or []] for k, c in json.load(open(os.path.join(HERE, 'elysium-cards.json')))['cards'].items()}
    except (OSError, ValueError, KeyError): words = {}
    try: gives = {c['name']: g for c in json.load(open(os.path.join(HERE, 'elysium-cards.json')))['cards'].values() for g in [levels(c)] if g}
    except (OSError, ValueError, KeyError): gives = {}
    by = {}
    for n, e in fx['crypt'].items(): e['words'] = words.get(str(e.get('id'))); by.setdefault(bare(n), []).append(e)
    for n, g in gives.items():
        if n in fx['lib']: fx['lib'][n]['gives'] = g
    return fx['lib'], by

def level_ok(at, v):               # 'pot+pre' = both, an upper-case level = superior; None = no discipline
    if not at: return True
    d = v.get('disc') or {}; has, sup = set(d.get('all') or []), set(d.get('sup') or [])
    if v.get('flight') or 'flight' in has: has.add('flight'); sup.add('flight')   # it has no levels
    return any(all((x.lower() in sup) if x.isupper() else (x.lower() in has) for x in part.split('+')) for part in re.split(r'/| or ', at))

def mode_lacks(m, v, title):         # the same for one level of a card ('[pot] Requires a prince'): title, clan, sect, capacity, trait
    q = m.get('req') or {}; w = []; t = low(title or v.get('title'))
    if (q.get('title') and not t) or (q.get('titles') and not any(t and (t == low(x) or low(x) in t) for x in q['titles'])): w.append('its level asks a title')
    if q.get('clan') and not any(low(k) in low(v.get('clan')).split('/') for k in q['clan']): w.append('its level asks clan ' + '/'.join(q['clan']))
    if q.get('sect') and low(v.get('sect')) != low(q['sect']): w.append('its level asks sect ' + q['sect'])
    if q.get('sects') and low(v.get('sect')) not in map(low, q['sects']): w.append('its level asks sect ' + '/'.join(q['sects']))
    if q.get('anarch') and low(v.get('sect')) != 'anarch': w.append('its level asks an Anarch')
    if (q.get('capMin') and (v.get('cap') or 0) < q['capMin']) or (q.get('capMax') and (v.get('cap') or 0) > q['capMax']): w.append('its level asks another capacity')
    if q.get('words') and v.get('words') is not None and not all(low(x) in v['words'] for x in q['words']): w.append('its level asks the trait ' + ' and '.join(q['words']))
    return w

def faults(e, v, title=None, play=False):      # what the card asks that this vampire has not. play: a modifier, a reaction or a combat card, which only a level of the library plays (an action's own lines play it too)
    q = e.get('req') or {}; w = []; ms = [m for m in e.get('modes') or []]
    if 'equip' in (e.get('t') or []) and not q.get('disc'): ms = []   # 'The bearer with Auspex [aus] gets +1 intercept': a line's level is what it gives, not what the card asks (Bowl of Convergence, Drum of Xipe Totec)
    if ms and not any(level_ok(m.get('at'), v) for m in ms): w.append('discipline ' + '/'.join(str(m.get('at')) for m in ms))
    elif play and ms and all(m.get('no') for m in ms if level_ok(m.get('at'), v)): w.append('a level that the library closes (%s)' % '; '.join(str(m.get('no')) for m in ms if level_ok(m.get('at'), v)))
    elif play and ms:                # a way of playing it whose own requirement it meets
        own = [mode_lacks(m, v, title) for m in ms if level_ok(m.get('at'), v) and not m.get('no')]
        if all(own): w.append(min(own, key=len)[0])
    if q.get('words') and v.get('words') is not None and not all(low(x) in v['words'] for x in q['words']): w.append('the trait ' + ' and '.join(q['words']))
    if not ms and q.get('disc') and not all(x in ((v.get('disc') or {}).get('all') or []) for x in q['disc']): w.append('discipline ' + '+'.join(q['disc']))
    if q.get('clan') and not any(low(k) == low(v.get('clan')) for k in q['clan']): w.append('clan %s, not %s' % ('/'.join(q['clan']), v.get('clan')))
    if q.get('path') and low(v.get('path')) != low(q['path']): w.append('Path %s, not %s' % (q['path'], v.get('path')))
    if q.get('sect') and low(v.get('sect')) != low(q['sect']): w.append('sect %s, not %s' % (q['sect'], v.get('sect')))
    if q.get('titles'):
        t = [low(title)] if title else [low(v.get('title'))]
        if not any(k and any(k == x or x in k for x in map(low, q['titles'])) for k in t): w.append('title %s, not %s' % ('/'.join(q['titles']), title or v.get('title')))
    elif q.get('title') and not (title or v.get('title')): w.append('a title')
    if e.get('anarchReq') and low(v.get('sect')) != 'anarch': w.append('an Anarch, not %s' % v.get('sect'))
    y = e.get('by') or {}; t = low(title or v.get('title'))
    if y.get('sect') and low(v.get('sect')) != low(y['sect']): w.append('called by a %s, not %s' % (y['sect'], v.get('sect')))
    if (y.get('titled') and not t) or (y.get('titles') and not any(x in t for x in map(low, y['titles']))): w.append('called by a titled vampire, not %s' % (t or 'one without'))
    if q.get('capMin') and (v.get('cap') or 0) < q['capMin']: w.append('capacity %d+, not %s' % (q['capMin'], v.get('cap')))
    return w

GENERIC = {'after', 'card-action', 'round-end'}   # windows of cards that a line of the card file plays, not a level of the library (round-end: Disarm, Pulled Fangs)
PUT = {'equip': {'equip', 'retainer'}, 'recruit': {'ally'}}   # what an action puts in play, by its kind
def action_card(e, d):             # is this row's card the one the vampire played for the action (not a card in play it used or burned)
    ty, k = set(e.get('t') or []), d.get('kind')
    if k == 'burnCard' or d.get('inPlay') or (k == 'rush' and d.get('via') not in (None, 'card')): return False
    return bool(ty & {'action', 'political'}) or bool(PUT.get(k, set()) & ty)

def richer(v, g):                  # that vampire with what it was given: a level it had not, or the superior one
    d = v.get('disc') or {}; has, sup = set(d.get('all') or []), set(d.get('sup') or [])
    for x, n in g:
        for _ in range(n): (sup if x in has else has).add(x)
    return dict(v, disc={'all': sorted(has), 'sup': sorted(sup)})

def audit_rows(rows, lib, crypt, out):
    deck = {}; ready = {}; title = {}; got = collections.defaultdict(list)   # got: the levels given, by bot and vampire (None: a master whose row names no vampire)
    for r in rows:
        t, b, d = r.get('type'), r.get('bot'), r.get('data') or {}
        if t == 'manifest': deck[b] = d.get('deck')
        elif t == 'snapshot': ready[b] = [x.get('n') for x in d.get('ready') or [] if isinstance(x, dict)]
        elif t == 'title' and d.get('vamp'): title[bare(d['vamp'])] = d.get('title')
        elif t == 'ip' and d.get('what') == 'master': got[b, bare(d['on']) if d.get('on') else None] += (lib.get(d.get('card')) or {}).get('gives') or []
        elif t in ('play', 'through', 'blocked') and d.get('card') and d.get('vamp'):
            e = lib.get(d['card']); who = bare(d['vamp'])
            if t != 'play' and not (e and action_card(e, d)): continue
            if t == 'play' and str(d.get('window') or '').endswith('-ip'): continue   # a use of a card in play: its requirement was for playing it
            if not e and bare(d['card']) in crypt: continue   # a vampire's own text, used as a card is: nobody else could
            if not e: out['unknown'][d['card']] += 1; continue
            if who not in crypt: out['other'] += 1; continue
            out['n'] += 1
            helps = any(set((m.get('fx') or {})) & HELP for m in e.get('modes') or [])
            names = [who] + ([bare(x) for x in ready.get(b) or []] if helps else [])
            best = None
            for nm in names:
                g = got[b, nm] + got[b, None]
                for v in crypt.get(nm) or []:
                    if g: v = richer(v, g)
                    w = faults(e, v, title.get(nm), t == 'play' and d.get('window') not in GENERIC)
                    if best is None or len(w) < len(best): best = w
                if best == []: break
            if t != 'blocked' and e.get('gives'): got[b, who] += e['gives']   # an action or a card of its own that it carries
            if best: out['bad'][(d['card'], who, deck.get(b), d.get('window') or d.get('kind') or 'action', '; '.join(best))] += 1

def audit(S, data=None):           # one series directory -> its counts (importable)
    lib, crypt = data or load()
    out = {'n': 0, 'other': 0, 'matches': 0, 'bad': collections.Counter(), 'unknown': collections.Counter()}
    for f in sorted(glob.glob(S + '/match-*.jsonl')):
        out['matches'] += 1
        with open(f) as h: audit_rows((json.loads(l) for l in h if '"play"' in l or '"through"' in l or '"blocked"' in l or '"manifest"' in l or '"snapshot"' in l or '"title"' in l or '"ip"' in l), lib, crypt, out)
    return out

def self_test():
    lib = {'Might': {'t': ['master'], 'gives': [('pot', 1)]}, 'Slam': {'req': {'disc': ['pot']}, 'modes': [{'at': 'pot', 'fx': {}}, {'at': 'POT', 'fx': {}}]}, 'Domain': {'req': {'title': True, 'titles': ['prince', 'justicar']}, 'modes': [{'at': None, 'fx': {}}]},
           'Cloak': {'modes': [{'at': 'OBF', 'fx': {'stealthOther': {}}}]}, 'Pair': {'modes': [{'at': 'cel+PRE', 'fx': {}}]}, 'Clan': {'req': {'clan': ['Ravnos'], 'path': None, 'capMin': 5}, 'modes': []}, 'Faith': {'req': {'path': 'Caine'}, 'modes': []},
           'Rally': {'t': ['action'], 'anarchReq': True, 'modes': []}, 'Edict': {'t': ['political'], 'by': {'sect': 'Camarilla', 'titled': True}, 'modes': []}, 'Raid': {'t': ['action'], 'req': {'disc': ['obf']}, 'modes': [{'at': 'obf', 'fx': {}}]}, 'Rank': {'req': {'title': True}, 'modes': []}, 'Gun': {'t': ['equip'], 'req': {'clan': ['Ravnos']}, 'modes': []},
           'Bowl': {'t': ['equip'], 'modes': [{'at': 'aus', 'fx': {}}, {'at': 'AUS', 'fx': {}}]}, 'Doll': {'t': ['equip'], 'req': {'disc': ['nec']}, 'modes': [{'at': 'nec', 'fx': {}}]},
           'Wing': {'t': ['mod'], 'req': {'disc': ['flight']}, 'modes': [{'at': 'FLIGHT', 'fx': {}}]}, 'Shut': {'t': ['mod'], 'modes': [{'at': 'pot', 'no': 'fx put', 'fx': {}}]}, 'Watch': {'t': ['react'], 'req': {'words': ['black hand']}, 'modes': [{'at': None, 'fx': {}}]}, 'Own': {'t': ['mod'], 'modes': [{'at': 'obf', 'req': {'titles': ['prince'], 'title': True}, 'fx': {}}]}}
    crypt = {'Ann': [{'cap': 4, 'words': [], 'clan': 'Brujah', 'sect': 'Anarch', 'disc': {'all': ['cel', 'pot', 'pre'], 'sup': ['pre']}}], 'Bo': [{'cap': 6, 'clan': 'Ravnos', 'sect': 'Camarilla', 'title': 'Prince', 'path': 'Caine', 'disc': {'all': ['obf'], 'sup': ['obf']}}], 'Cy': [{'cap': 3, 'flight': True, 'words': ['black hand'], 'clan': 'Gargoyle', 'sect': 'Sabbat', 'disc': {'all': ['obf'], 'sup': []}}]}
    def run(*rows):
        o = {'n': 0, 'other': 0, 'matches': 1, 'bad': collections.Counter(), 'unknown': collections.Counter()}
        audit_rows([{'type': 'manifest', 'bot': 'B', 'data': {'deck': 'x'}}, {'type': 'snapshot', 'bot': 'B', 'data': {'ready': [{'n': 'Ann (G6)'}, {'n': 'Bo'}]}}] + [{'type': t, 'bot': 'B', 'data': d} for t, d in rows], lib, crypt, o); return sum(o['bad'].values())
    P = lambda c, v: ('play', {'card': c, 'vamp': v}); A = lambda c, v, k=None, t='through', **o: (t, dict({'card': c, 'vamp': v, 'kind': k}, **o))
    T = [(run(P('Slam', 'Ann (G6)')), 0, 'the basic level is enough'), (run(P('Slam', 'Bo')), 1, 'planted: no Potence'), (run(P('Pair', 'Ann')), 0, 'two disciplines, one superior'), (run(P('Pair', 'Bo')), 1, 'planted: neither'),
         (run(P('Domain', 'Bo')), 0, 'a printed prince'), (run(P('Domain', 'Ann')), 1, 'planted: no title'), (run(('title', {'vamp': 'Ann', 'title': 'Justicar'}), P('Domain', 'Ann')), 0, 'a title taken in play'),
         (run(P('Cloak', 'Ann')), 0, 'a helper: another ready vampire has it'), (run(P('Clan', 'Bo')), 0, 'clan and capacity'), (run(P('Clan', 'Ann')), 1, 'planted: clan and capacity'), (run(P('Faith', 'Ann')), 1, 'planted: no Path'), (run(P('Slam', 'A Zombie')), 0, 'an ally is not judged'),
         (run(A('Rally', 'Ann')), 0, 'an action by an Anarch'), (run(A('Rally', 'Bo')), 1, 'planted: an action that asks an Anarch'), (run(A('Rally', 'Bo', t='blocked')), 1, 'planted: the same, blocked'), (run(A('Rally', 'Bo', 'burnCard')), 0, 'an action to burn it is no play of it'),
         (run(A('Edict', 'Bo', 'political')), 0, 'called by a titled vampire of the sect'), (run(A('Edict', 'Ann', 'political')), 1, 'planted: called by another'), (run(A('Raid', 'Ann')), 1, 'planted: an action card without the discipline'),
         (run(P('Rank', 'Ann')), 1, 'planted: any title'), (run(A('Gun', 'Ann', 'equip')), 1, 'planted: an equipment of another clan'), (run(A('Gun', 'Ann', 'equip', t='blocked')), 1, 'planted: the same, blocked'), (run(A('Gun', 'Ann', 'rush', via='grant')), 0, 'a card in play that grants the action'),
         (run(P('Wing', 'Cy')), 0, 'Flight has no levels'), (run(P('Wing', 'Ann')), 1, 'planted: no Flight'), (run(P('Shut', 'Ann')), 1, 'planted: a level that the library closes'), (run(('play', {'card': 'Shut', 'vamp': 'Ann', 'window': 'round-end'})), 0, 'the same, played from its line as a round ends'), (run(P('Watch', 'Cy')), 0, 'the trait'), (run(P('Watch', 'Ann')), 1, 'planted: not the trait'), (run(P('Own', 'Bo')), 0, 'its level asks a prince'), (run(P('Own', 'Cy')), 1, 'planted: the level asks a prince'),
         (run(A('Bowl', 'Ann', 'equip')), 0, "'the bearer with Auspex gets': no requirement"), (run(A('Doll', 'Ann', 'equip')), 1, 'planted: an equipment that asks a discipline'),
         (run(('play', {'card': 'Domain', 'vamp': 'Ann', 'window': 'stealth-ip'})), 0, 'a use of a card in play is no play of it (Camarilla Conclave)'), (run(('play', {'card': 'Domain', 'vamp': 'Ann', 'window': 'mod-votes'})), 1, 'planted: the same card from the hand')]
    M = lambda on=None: ('ip', {'card': 'Might', 'what': 'master', 'on': on})
    T += [(run(M('Bo'), P('Slam', 'Bo')), 0, 'a level from a master that lies on it'), (run(M('Ann (G6)'), P('Slam', 'Bo')), 1, 'planted: the master lies on another'), (run(M(), P('Slam', 'Bo')), 0, 'a master whose row names no vampire'),
          (levels({'lines': [{'on': 'holds', 'fx': [{'do': 'level', 'n': 1, 'of': 'pre', 'to': 'bearer'}]}, {'on': 'play'}]}), [('pre', 1)], 'the file names the level')]
    bad = [m for g, w, m in T if g != w]
    print('ana-req --self-test: %d of %d checks passed%s' % (len(T) - len(bad), len(T), ''.join('\n  FAIL ' + m for m in bad))); return 1 if bad else 0

if __name__ == '__main__':
    if '--self-test' in sys.argv: sys.exit(self_test())
    data = load(); rc = 0
    for S in sys.argv[1:]:
        o = audit(S, data); n = sum(o['bad'].values()); rc |= 1 if n or not o['n'] else 0
        print('%s  %s: %d matches, %d cards played by a vampire (%d by an ally), %d against the card\'s requirements%s' % ('FAIL' if n or not o['n'] else 'PASS', S, o['matches'], o['n'], o['other'], n, (' · cards the data lacks: ' + ', '.join(o['unknown'])) if o['unknown'] else ''))
        for k, c in o['bad'].most_common(20): print('  %4d  %s by %s (%s, %s): %s' % (c, k[0], k[1], k[2], k[3], k[4]))
    sys.exit(rc)
