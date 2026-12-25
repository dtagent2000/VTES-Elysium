#!/usr/bin/env python3
# ana-block.py <serie>... -- the stealth / intercept / block audit against the base rules (VEKN 6.x):
#  directed actions 0 stealth, undirected +1; a block succeeds when intercept >= stealth (raw, may go below 0);
#  after a block attempt the acting minion plays stealth, the blocker answers with intercept, alternating.
import json,glob,sys,collections
def audit(S):   # one series directory -> its counts (C2: importable, ana-gates.py reads it)
    R=collections.Counter(); ex=collections.defaultdict(list)
    for f in sorted(glob.glob(S+'/match-*.jsonl')):
        rows=[json.loads(l) for l in open(f)]; rows=[r for r in rows if 'bot' in r]; rows.sort(key=lambda r:r['t'])
        deck={r['bot']:r['data']['deck'] for r in rows if r['type']=='manifest'}
        seat={r['bot']:r['data'].get('seat') for r in rows if r['type']=='manifest'}
        ends=[i for i,r in enumerate(rows) if r['type'] in ('through','blocked','action-never') or (r['type']=='referendum' and not r['data'].get('passed'))]   # 15 Nov 2026 (bot v0.6.229, the bench round): a FAILED referendum is an action's end too -- it writes no through / blocked row, so its window ran into the next action's and a vampire's block attempt in each read as R6 (two in one action: 2 on the bench round's combined arm, both a failed referendum); 25 Dec 2026 (bot v0.7.6): so is one that was cancelled (`action-never`: Direct Intervention, Tangle Atropos' Hand): its vampire may act again, and the same one block it
        prev=-1
        for i in ends:
            end=rows[i]; A=end['bot']; win=rows[prev+1:i+1]; prev=i
            kind=end['data'].get('kind') or ('bleed' if end['data'].get('card') in (None,) else 'card')
            st=[r for r in win if r['bot']==A and r['type']=='play' and r['data'].get('window') in ('stealth','stealth-lock')]   # v0.6.205: + The Labyrinth's lock (window 'stealth-lock'), spent by the same contest as a stealth card
            ic=[r for r in win if r['bot']!=A and r['type']=='play' and r['data'].get('window') in ('react-intercept','intercept-lock')]   # v0.6.215: + a location's intercept lock (Market Square, Channel 10 ...); Creepshow Casino's announce stealth has its own window 'stealth-announce' and is no answer to a block (not counted in st)
            bm=[r for r in win if r['bot']!=A and r['type']=='block-made']
            R['actions']+=1
            if st and not bm: R['R1 stealth played, NO block attempt']+=1; ex['R1'].append((deck[A], [r['data'].get('card') for r in st], end['type'], kind))
            if ic and not bm: R['R2 intercept played, no block attempt']+=1
            # R6: the same vampire attempting twice in one action
            # 22 Dec 2026 (bot v0.7.0): a body is its id (two copies of one ally share a name), and a bleed that was bounced away and
            # came back may be attempted again by the vampire that failed before [ANK 20171017, Faceless Night]: each bounce of that seat starts a new count
            seen=collections.Counter(); leg=collections.Counter()
            for r in win:
                if r['bot']!=A and r['type']=='play' and r['data'].get('window')=='react-bounce': leg[r['bot']]+=1
                if r['bot']!=A and r['type']=='block-made' and r['data'].get('vamp'): seen[(r['data'].get('vamp'), r['data'].get('id'), r['bot'], leg[r['bot']])]+=1
            for (n,_i,_b,_l),k in seen.items():
                if n and k>1: R['R6 same vampire attempted twice in one action']+=1; ex['R6'].append((deck[A], n, k, end['type']))
            # R7: the same reaction card twice by the same minion in one action
            pairs=collections.Counter((r['bot'], r['data'].get('vamp'), r['data'].get('card')) for r in ic)
            for (b,v,c),k in pairs.items():
                if k>1: R['R7 same intercept card twice by one minion']+=1; ex['R7'].append((deck[b], v, c, k))
            for r in win:
                d=r['data']
                if r['type']=='stealth-stack' and r['bot']==A and d.get('answer', d.get('contest')) and (d.get('tally') or {}).get('a',0) > (d.get('tally') or {}).get('b',0): R['R3 stealth look while stealth ALREADY beats intercept']+=1
                if r['type']=='intercept-stack' and d.get('answer') and (d.get('tally') or {}).get('b',0) >= (d.get('tally') or {}).get('a',0): R['R3b intercept look answering while intercept ALREADY blocks']+=1
            if bm and not ic and end['type']=='blocked':
                R['blocked with no intercept card']+=1
            if end['type']=='blocked': R['blocked']+=1
            if bm and end['type']=='through': R['attempted but through']+=1
    return R, ex

if __name__ == '__main__':
  for S in sys.argv[1:]:
    R, ex = audit(S)
    print('##',S)
    for k in sorted(R): print('  %-58s %s'%(k,R[k]))
    for k in ex: print('  ex',k, ex[k][:5])
