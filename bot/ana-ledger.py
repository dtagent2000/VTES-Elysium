#!/usr/bin/env python3
# ana-ledger.py <serie>... -- the two-sided ledger audit (v0.6.163 bug sweep): every effect that moves something between two bots must balance.
#  1 bleed: each took-bleed pairs with an actor 'through' within 6 s (victim > actor only with the actor's modifier plays; victim < actor only with the victim's own reduction -- v0.6.200);
#           and (v0.6.202) each bleed 'through' of 1+ pairs with a victim row within 8 s -- 'VANISHED' = a block attempt in the actor's reactions-only window was refused and the
#           target dropped the bleed as 'contested, unresolved' (found by R2's smokes: after a late bounce the new target may block by the card text; after a modifier it may not).
#           v0.6.203 fixed it (the new target's block step; a bot actor's It resolves lands an attempt it never took up; 'through' moved to the resolution, with `final`): the gate is 0.
#           C2 (11 Nov 2026): a bleed through after the game ended (the oust that left one Methuselah; the sim lets the survivor finish its turn at an empty
#           table) is its own row, 'through after game ended' -- every 'THROUGH, NO SEAT TOOK IT' of the sims since v0.6.213 was one (225 on the 240-match
#           design; the Toreador report checked them). Before the end the row stays a fault.
#  2 combat names: round-1 rows whose opponent is null / not the vampire that names me back
#  3 combat numbers: my dealt vs the opponent's taken on reciprocal rows (prevent / Crows / combat ends explain the differences); v0.6.236 (the pilot's review, K4): a
#           weapon strike the struck side nulled (its `weapon-nulled` row: Blood Rage / Blood Fury / Bollix [tha] / Soul Burn not dodged, the striker's
#           weapon inflicts no damage this round) is a one-sided row by design -- the striker cannot know -- and is counted as explained, apart
#  4 steal: stole (stealer) vs stolenFromMe (victim) totals; v0.6.196: and PER ROUND -- each stealer row paired with its victim's row (a total can hide two errors behind one excuse: 'capping' hid the stealer gaining from an empty vampire)
#  5 creep: Creeping Sabotage placements vs victim took-pooldmg via creep
import json,glob,sys,collections
def audit(S):   # one series directory -> its counts (C2: importable, ana-gates.py reads it)
    R=collections.Counter()
    for f in sorted(glob.glob(S+'/match-*.jsonl')):
        rows=[json.loads(l) for l in open(f)]; rows=[r for r in rows if 'bot' in r]; rows.sort(key=lambda r:r['t'])
        plays=[r for r in rows if r['type']=='play']
        for i,r in enumerate(rows):
            if r['type']=='took-bleed':
                prev=[x for x in rows[max(0,i-60):i] if x['type']=='through' and x['bot']!=r['bot'] and x['data'].get('kind') in (None,'bleed') and r['t']-x['t']<6000]
                if not prev: R['1 bleed: no actor row']+=1; continue
                a=prev[-1]; diff=r['data']['n']-(a['data']['final'] if 'final' in a['data'] else a['data'].get('n',0))   # v0.6.203: 'through' is emitted at the resolution and carries `final` (what lands); older traces compare the announced n
                mods=[p for p in plays if p['bot']==a['bot'] and a['t']-3000<=p['t']<=r['t']]
                red=[p for p in plays if p['bot']==r['bot'] and p['data'].get('window')=='react-reduce' and a['t']-8000<=p['t']<=r['t']]   # v0.6.200: the target's own reduction (Protected District / Telepathic Misdirection class) -- honoured since R1, so a smaller hit is the rule working
                cap=[p for p in rows if p['bot']==r['bot'] and p['type']=='ip' and p['data'].get('what')=='ceiling' and p['data'].get('n')==r['data']['n'] and a['t']-8000<=p['t']<=r['t']]   # a card limits the pool that I burn to a bleed (Protected Resources): the bleed is what it was
                R['1 bleed: equal' if diff==0 else ('1 bleed: more, actor modifiers' if diff>0 and mods else ('1 bleed: MORE, UNEXPLAINED' if diff>0 else ('1 bleed: less, target reduced' if red else '1 bleed: less, a ceiling on the pool' if cap else '1 bleed: LESS, UNEXPLAINED')))]+=1
        seats=len({r['bot'] for r in rows if r['type']=='manifest'}); oust_t={}   # C2 (11 Nov 2026): the game ends at the oust that leaves one Methuselah
        for r in rows:
            if r['type']=='ousted' and r['bot'] not in oust_t: oust_t[r['bot']]=r['t']
        end=sorted(oust_t.values())[seats-2] if seats>=2 and len(oust_t)>=seats-1 else None
        for i,r in enumerate(rows):   # v0.6.202: the other direction -- a bleed that went THROUGH and that no seat took. The pairing above starts from the victim's row, so a bleed nobody took was invisible: R2's smokes found 17 in 10 matches (and 3 in 2 on v0.6.201), every one bounced late and then BLOCKED by the new target
            d=r['data'] if isinstance(r.get('data'),dict) else {}
            if r['type']!='through' or d.get('kind') not in (None,'bleed') or d.get('card')=='hunt' or (d.get('n') or 0)<1: continue
            after=[x for x in rows[i+1:i+400] if x['t']-r['t']<=8000]
            if any(x['type'] in ('took-bleed','ousted') and x['bot']!=r['bot'] for x in after): continue
            bounced=any(x['type']=='play' and x['data'].get('window')=='react-bounce' and abs(x['t']-r['t'])<=6000 for x in rows[max(0,i-40):i+200])
            blk=any(x['type']=='block-made' and x['bot']!=r['bot'] and x['t']-r['t']<=6000 for x in after)
            red=any(x['type']=='play' and x['data'].get('window')=='react-reduce' and abs(x['t']-r['t'])<=8000 for x in rows[max(0,i-40):i+200])
            R['1 bleed: VANISHED -- bounced late, the new target blocked (refused)' if bounced and blk else ('1 bleed: VANISHED -- a block attempt after blocks were declined (refused)' if blk else ('1 bleed: through, reduced to nothing' if red else ('1 bleed: through after game ended' if end is not None and r['t']>=end else '1 bleed: THROUGH, NO SEAT TOOK IT')))]+=1
        cr=[r for r in rows if r['type']=='combat-round']
        for r in cr:
            d=r['data']
            R['4 steal: stole']+=d.get('stole') or 0; R['4 steal: stolenFromMe']+=d.get('stolenFromMe') or 0
            if d.get('stole'):
                vic=[x for x in cr if x['bot']!=r['bot'] and x['data'].get('round')==d.get('round') and abs(x['t']-r['t'])<4000 and x['data'].get('vamp')==d.get('opp') and x['data'].get('opp')==d.get('vamp')]
                vic.sort(key=lambda x: abs(x['t']-r['t']))   # two combats of the same two within 4 s (Psyche! [CEL]): the nearer row
                if not vic: R['4 steal pairs: no victim row']+=1
                else:
                    sv=vic[0]['data'].get('stolenFromMe') or 0
                    R['4 steal pairs: equal' if sv==d['stole'] else ('4 steal pairs: STOLE > VICTIM LOST' if d['stole']>sv else '4 steal pairs: VICTIM LOST > STOLE')]+=1
            if d.get('round')!=1: continue
            back=[x for x in cr if x['bot']!=r['bot'] and x['data'].get('round')==1 and abs(x['t']-r['t'])<4000 and x['data'].get('opp')==d.get('vamp')]
            mutual=[x for x in back if x['data'].get('vamp')==d.get('opp')]   # v0.6.172: back-to-back combats within 4 s made one-sided pairs look like a wrong name
            if mutual: back=mutual
            back.sort(key=lambda x: abs(x['t']-r['t']))
            if d.get('opp') is None: R['2 names: opp NULL']+=1
            elif back and d.get('opp')!=back[0]['data'].get('vamp') and not [x for x in cr if x['bot']!=r['bot'] and x['data'].get('round')==1 and abs(x['t']-r['t'])<9000 and x['data'].get('vamp')==d.get('opp') and x['data'].get('opp')==d.get('vamp')]: R['2 names: opp WRONG']+=1
            elif back: R['2 names: right']+=1
            else: R['2 names: no reciprocal row']+=1
            if back:
                o=back[0]['data']
                if d.get('range')!=o.get('range'): R['3 combat: RANGE DISAGREES']+=1
                if isinstance(d.get('dealt'),(int,float)) and isinstance(o.get('taken'),(int,float)):
                    df=o['taken']-d['dealt']
                    nulled=df<0 and any(x['type']=='weapon-nulled' and x['bot']==back[0]['bot'] and x['data'].get('vamp')==o.get('vamp') and x['data'].get('by') in (None,d.get('vamp')) and abs(x['t']-back[0]['t'])<4000 for x in rows)   # v0.6.236 (K4)
                    R['3 combat: dealt==taken' if df==0 else ('3 combat: taken<dealt, weapon nulled' if nulled else ('3 combat: taken<dealt' if df<0 else '3 combat: taken>dealt'))]+=1
        R['5 creep: placed']+=sum(1 for r in rows if r['type']=='through' and r['data'].get('card')=='Creeping Sabotage')
        R['5 creep: victim burns']+=sum(1 for r in rows if r['type']=='took-pooldmg' and r['data'].get('via')=='creep')
    return R

if __name__ == '__main__':
  for S in sys.argv[1:]:
    R = audit(S)
    print('##',S)
    for k in sorted(R): print('  %-36s %s'%(k,R[k]))
