#!/usr/bin/env python3
"""draft19.py - every Draft roster's best eleven for GW18-20, his roster, and the free agents by GW19 forecast. Swaps are like for like."""
import json,itertools
import os,sys
R=os.path.dirname(os.path.abspath(__file__))+'/eng/'; os.chdir(sys.argv[1] if len(sys.argv)>1 else R+'../raw')   # folder of the Draft pulls: dleague, delem, dboot (.json)
s=json.load(open(R+'solver_in.json'));se=json.load(open(R+'season_in.json'));P={p['id']:p for p in s['players']}
did={p['did']:p['id'] for p in s['players'] if p.get('did')}
lg=json.load(open('dleague.json'));own={x['element']:x['owner'] for x in json.load(open('delem.json'))['element_status']}
ent={e['entry_id']:e['entry_name'] for e in lg['league_entries']}
me=[k for k,v in ent.items() if v=='Yoh-Nited'][0]
db={e['id']:e for e in json.load(open('dboot.json'))['elements']}
print('id',me,'unmapped owned',[db[e]['web_name'] for e,o in own.items() if o and e not in did])
def sqd(o): return [did[e] for e,w in own.items() if w==o and e in did]
free=[did[e] for e,w in own.items() if w is None and e in did]
def best(sq,k):
    b=(-1,None)
    G=sorted([i for i in sq if P[i]['p']==1],key=lambda i:-P[i]['ep'][k])[:1]
    f={p:sorted([i for i in sq if P[i]['p']==p],key=lambda i:-P[i]['ep'][k]) for p in(2,3,4)}
    for d in(3,4,5):
        for m in(2,3,4,5):
            a=11-1-d-m
            if 1<=a<=3 and len(f[2])>=d and len(f[3])>=m and len(f[4])>=a:
                x=G+f[2][:d]+f[3][:m]+f[4][:a];v=sum(P[i]['ep'][k] for i in x)
                if v>b[0]: b=(v,x)
    return b
if __name__=='__main__':
    for o,n in ent.items(): print(n,[round(best(sqd(o),k)[0],1) for k in(0,1,2)])
    M=sqd(me)
    for i in sorted(M,key=lambda i:(P[i]['p'],-P[i]['ep'][1])): print('ME',P[i]['p'],P[i]['n'],P[i]['t'],P[i]['ep'],P[i]['start'],P[i]['st'])
    for p in(1,2,3,4):
        print('FREE',p,[(P[i]['n'],P[i]['t'],[round(v,1) for v in P[i]['ep']],P[i]['start']) for i in sorted([i for i in free if P[i]['p']==p],key=lambda i:-P[i]['ep'][1])[:9]])
