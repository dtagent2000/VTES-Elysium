#!/usr/bin/env python3
"""tools/coin-bench.py v1.0.0 (22 Dec 2026, RULINGS D-150) -- does a change help? Tested inside the matches: every bot of every match has each
change or not by a coin of its own seed, all changes in one run, and a regression reads each one's VP beside the deck, the table and the seat.

  coin-bench.py run DIR --variants FILE --factors a,b,c [--matches 64] [--seed 1] [--pods FILE] [--src bot/]
  coin-bench.py fit DIR [DIR ...] --factors a,b,c
  coin-bench.py --self-test

VARIANTS: 'OLD\\n===>\\nNEW' pairs separated by '\\n#####\\n'; OLD stands once in elysium-bot.js, NEW asks `XP(this, 0)` where the first
factor's coin decides, `XP(this, 1)` for the second ... up to eight. DIR gets a patched copy of the bot (never the repository's own files) and
one sim directory per pod. PODS: a line per table of four deck keys; without it, 13 tables over the 18 V5 decks. Each match has its own deal
(`--bench none`: L-100). Put a factor that does nothing beside the real ones: it must stay within two standard errors. About a match a second;
800 matches give a standard error of 0.05 VP a factor over all decks, 0.2 for one deck. DIR lies outside the repository."""
import argparse, collections, glob, json, math, os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); BOT = os.path.dirname(HERE)
PODS = ['tzimisce,pathcathari,salubri,hecata', 'lasombra,ravnos,gangrel,pathpower', 'brujah,ministry,banuhaqim,pathdeath', 'pathcaine,toreador,ventrue,malkavian',
        'tzimisce,lasombra,brujah,toreador', 'pathcathari,ravnos,ministry,ventrue', 'salubri,gangrel,banuhaqim,malkavian', 'hecata,pathpower,pathdeath,nosferatu',
        'pathcaine,tremere,salubri,ravnos', 'gangrel,toreador,pathcathari,hecata', 'nosferatu,lasombra,pathdeath,ministry', 'pathpower,brujah,tzimisce,malkavian', 'banuhaqim,ventrue,pathcaine,tremere']
COIN = ("const WIRE_V", "function XP(b, k){ let x = ((b.o && b.o.rngSeed) | 0) ^ 0x5bd1e995; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); x ^= x >>> 15; "
        "return k === undefined ? (x >>> 4) & 255 : (x >>> (4 + k)) & 1; }   // coin-bench: this bot's coins\nconst WIRE_V")
MANIFEST = ("this._emit('manifest', { seat:", "this._emit('manifest', { xp: XP(this), seat:")

def patch(src, text):
    """the bot's source with the variants laid in; a pair whose OLD is not there exactly once stops the run"""
    pairs = [tuple(x.split('\n===>\n')) for x in text.strip('\n').split('\n#####\n') if x.strip()]
    for i, p in enumerate(pairs):
        if len(p) != 2: raise SystemExit('coin-bench: variant %d is no OLD ===> NEW pair' % (i + 1))
        if src.count(p[0]) != 1: raise SystemExit('coin-bench: variant %d stands %d times in elysium-bot.js: %s' % (i + 1, src.count(p[0]), p[0][:90]))
        src = src.replace(p[0], p[1])
    for o, n in (MANIFEST, COIN):
        if src.count(o) < 1: raise SystemExit('coin-bench: the bot has no "%s"' % o[:40])
        src = src.replace(o, n, 1)
    return src

def run(a):
    d = os.path.abspath(a.dir); src = os.path.abspath(a.src)
    if d.startswith(os.path.dirname(BOT) + os.sep): raise SystemExit('coin-bench: DIR lies inside the repository')
    copy = os.path.join(d, 'bot'); os.makedirs(copy, exist_ok=True)
    subprocess.run("tar cf - --exclude=docs --exclude='*.md' . | tar xf - -C '%s'" % copy, shell=True, check=True, cwd=src)
    p = os.path.join(copy, 'elysium-bot.js'); open(p, 'w').write(patch(open(os.path.join(src, 'elysium-bot.js')).read(), open(a.variants).read()))
    subprocess.run(['node', '--check', p], check=True)
    pods = [l.strip() for l in open(a.pods)] if a.pods else PODS
    for i, pod in enumerate(x for x in pods if x):
        t = os.path.join(d, 'pod-%02d' % i)
        with open(t + '.out', 'w') as f:
            subprocess.run(['node', 'elysium-bot-sim.js', '--decks', pod, '--seatings', 'random', '--matches', str(max(1, a.matches // 4)), '--bench', 'none', '--seed', str(a.seed + 1000 * i), '--trace', t],
                           cwd=copy, stdout=f, stderr=subprocess.STDOUT, check=True)
        print('pod %d of %d: %s' % (i + 1, len(pods), pod), flush=True)
    fit([d], a.factors)

def rows_of(dirs, k):
    out = []
    for d in dirs:
        for fn in sorted(glob.glob(os.path.join(d, 'pod-*', 'match-*.jsonl'))):
            xp, dk, vp = {}, {}, None
            with open(fn) as h:
                for l in h:
                    if '"manifest"' in l:
                        r = json.loads(l)
                        if r.get('type') == 'manifest': xp[r['bot']] = r['data'].get('xp'); dk[r['bot']] = r['data']['deck']
                    elif '"type":"result"' in l: vp = json.loads(l)['data'].get('vp')
            for b, v in (vp or {}).items():
                if xp.get(b) is not None: out.append((os.path.dirname(fn) + '|' + dk[b], dk[b], int(re.match(r'B(\d+)', b).group(1)), [(xp[b] >> i) & 1 for i in range(k)], v))
    return out

def solve(rows, k):
    """VP ~ the deck at its table + the seat + the factors (least squares by the normal equations): the factors' coefficients, their standard errors and the residuals"""
    cells = sorted({r[0] for r in rows}); seats = sorted({r[2] for r in rows}); ci = {c: i for i, c in enumerate(cells)}; n0 = len(cells) + len(seats) - 1; p = n0 + k
    X = [[(ci[r[0]], 1.0)] + ([(len(cells) + seats.index(r[2]) - 1, 1.0)] if r[2] != seats[0] else []) + [(n0 + j, r[3][j] - 0.5) for j in range(k)] for r in rows]
    M = [[1e-9 if i == j else 0.0 for j in range(p)] + [1.0 if i == j else 0.0 for j in range(p)] for i in range(p)]; g = [0.0] * p
    for x, r in zip(X, rows):
        for i, u in x:
            g[i] += u * r[4]
            for j, v in x: M[i][j] += u * v
    for c in range(p):   # Gauss-Jordan: the right half becomes the inverse
        q = max(range(c, p), key=lambda i: abs(M[i][c])); M[c], M[q] = M[q], M[c]; d = M[c][c]; M[c] = [v / d for v in M[c]]
        for i in range(p):
            f = M[i][c]
            if i != c and f: M[i] = [a - f * b for a, b in zip(M[i], M[c])]
    C = [m[p:] for m in M]; b = [sum(C[i][j] * g[j] for j in range(p)) for i in range(p)]; res = [r[4] - sum(b[i] * u for i, u in x) for x, r in zip(X, rows)]
    s2 = sum(e * e for e in res) / max(1, len(rows) - p)
    return [(b[n0 + j], math.sqrt(max(0.0, C[n0 + j][n0 + j] * s2))) for j in range(k)], [[e + (r[3][j] - 0.5) * b[n0 + j] for e, r in zip(res, rows)] for j in range(k)]

def fit(dirs, factors):
    names = factors.split(','); k = len(names); rows = rows_of(dirs, k)
    if len(rows) < 20: raise SystemExit('coin-bench: %d seats read -- nothing to fit' % len(rows))
    co, base = solve(rows, k); print('%d seats, %d matches' % (len(rows), len(rows) // 4))
    for j, name in enumerate(names):
        per = []
        for d in sorted({r[1] for r in rows}):
            on = [base[j][i] for i, r in enumerate(rows) if r[1] == d and r[3][j]]; of = [base[j][i] for i, r in enumerate(rows) if r[1] == d and not r[3][j]]
            if len(on) < 3 or len(of) < 3: continue
            va = lambda L: sum((x - sum(L) / len(L)) ** 2 for x in L) / (len(L) - 1) / len(L)
            per.append('%s %+.2f±%.2f' % (d, sum(on) / len(on) - sum(of) / len(of), math.sqrt(va(on) + va(of))))
        print('## %s: %+.3f ± %.3f VP a match\n   %s' % (name, co[j][0], co[j][1], ' · '.join(per)))
    return co

def self_test():
    import random
    rnd = random.Random(7); ok = []; src = "a = 1;\nthis._emit('manifest', { seat: 1 });\nconst WIRE_V = 1;\n"
    ok.append(('a pair is laid once', 'XP(this, 0) ? 2 : 1' in patch(src, 'a = 1;\n===>\na = XP(this, 0) ? 2 : 1;') and 'function XP(' in patch(src, 'a = 1;\n===>\na = 3;')))
    for name, v in (('an OLD that is not there stops the run', 'b = 1;\n===>\nb = 2;'), ('a block that is no pair stops the run', 'a = 1;')):
        try: patch(src, v); ok.append((name, False))
        except SystemExit: ok.append((name, True))
    with tempfile.TemporaryDirectory() as d:   # a planted effect of 0.5 VP and a factor that does nothing
        os.makedirs(os.path.join(d, 'pod-00'))
        for m in range(400):
            L = []; vp = {}
            for s in range(4):
                x = rnd.getrandbits(8); b = 'B%d-%s' % (s + 1, 'abcd'[s]); L.append(json.dumps({'type': 'manifest', 'bot': b, 'data': {'deck': 'abcd'[s], 'xp': x}})); vp[b] = 1 + 0.3 * s + 0.5 * (x & 1) + rnd.gauss(0, 1)
            L.append(json.dumps({'type': 'result', 'data': {'vp': vp}}, separators=(',', ':')))
            open(os.path.join(d, 'pod-00', 'match-%04d.jsonl' % m), 'w').write('\n'.join(L) + '\n')
        co, _ = solve(rows_of([d], 2), 2)
        ok.append(('a planted effect of 0.5 is found (%+.2f ± %.2f)' % co[0], abs(co[0][0] - 0.5) < 3 * co[0][1] and co[0][0] > 4 * co[0][1]))
        ok.append(('a factor that does nothing is not (%+.2f ± %.2f)' % co[1], abs(co[1][0]) < 3 * co[1][1]))
    for n, r in ok: print('  %s %s' % ('ok ' if r else 'BAD', n))
    print('coin-bench --self-test: %d of %d checks passed' % (sum(r for _, r in ok), len(ok))); return 0 if all(r for _, r in ok) else 1

if __name__ == '__main__':
    if '--self-test' in sys.argv: sys.exit(self_test())
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sp = ap.add_subparsers(dest='cmd', required=True)
    r = sp.add_parser('run'); r.add_argument('dir'); r.add_argument('--variants', required=True); r.add_argument('--factors', required=True); r.add_argument('--matches', type=int, default=64)
    r.add_argument('--seed', type=int, default=1); r.add_argument('--pods'); r.add_argument('--src', default=BOT)
    f = sp.add_parser('fit'); f.add_argument('dirs', nargs='+'); f.add_argument('--factors', required=True)
    a = ap.parse_args(); run(a) if a.cmd == 'run' else fit(a.dirs, a.factors)
