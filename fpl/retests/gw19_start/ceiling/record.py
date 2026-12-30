# Each player's own scores this season against 10 and 13 points, with 90% intervals, and the four clubs' records.
import json, os, statistics as st, math
d=os.path.join(os.environ.get('GW_WORK','/tmp/gw19_start'),'')
bs=json.load(open(d+'bootstrap.json')); fx=json.load(open(d+'fixtures.json'))
T={t['id']:t for t in bs['teams']}
def wilson(k,n,z=1.645):
    if n==0: return (0,0)
    p=k/n; den=1+z*z/n; c=(p+z*z/(2*n))/den; h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
    return (round(c-h,3),round(c+h,3))
def cp(k,n,a=0.10):
    # Clopper-Pearson via bisection on binomial cdf
    from math import comb
    def cdf(k,n,p): return sum(comb(n,i)*p**i*(1-p)**(n-i) for i in range(0,k+1))
    def bis(f,lo=0.0,hi=1.0):
        for _ in range(60):
            m=(lo+hi)/2
            if f(m)>0: lo=m
            else: hi=m
        return (lo+hi)/2
    lo=0.0 if k==0 else bis(lambda p: a/2-(1-cdf(k-1,n,p)))
    hi=1.0 if k==n else bis(lambda p: cdf(k,n,p)-a/2)
    return (round(lo,3),round(hi,3))
fin=[f for f in fx if f.get('finished') and f['team_h_score'] is not None]
def teamrec(tid):
    hm=[f for f in fin if f['team_h']==tid]; aw=[f for f in fin if f['team_a']==tid]
    return dict(played=len(hm)+len(aw),home=len(hm),away=len(aw),
      gf_home=sum(f['team_h_score'] for f in hm),ga_home=sum(f['team_a_score'] for f in hm),
      gf_away=sum(f['team_a_score'] for f in aw),ga_away=sum(f['team_h_score'] for f in aw))
out={}
for pid in (40,480):
    e=[x for x in bs['elements'] if x['id']==pid][0]
    es=json.load(open(d+'e%d.json'%pid)); H=es['history']
    tid=e['team']; tr=teamrec(tid)
    print('='*70); print(e['web_name'],T[tid]['name'],'cost',e['now_cost']/10,'status',e['status'],'news',repr(e['news']))
    print('club finished matches',tr['played'],'history rows',len(H))
    print('rows:')
    for r in H:
        print(' GW%2d %s %-14s %d-%d min%3d st%d pts%3d g%d a%d cs%d b%d bps%3d yc%d rc%d pm%d dc%2d xg%s xa%s xgi%s'%(r['round'],'H' if r['was_home'] else 'A',T[r['opponent_team']]['name'],r['team_h_score'] if r['team_h_score'] is not None else -1,r['team_a_score'] if r['team_a_score'] is not None else -1,r['minutes'],r['starts'],r['total_points'],r['goals_scored'],r['assists'],r['clean_sheets'],r['bonus'],r['bps'],r['yellow_cards'],r['red_cards'],r['penalties_missed'],r['defensive_contribution'],r['expected_goals'],r['expected_assists'],r['expected_goal_involvements']))
    P=[r for r in H if r['minutes']>0]; S=[r for r in H if r['starts']==1]; SUB=[r for r in P if r['starts']==0]
    mins=sum(r['minutes'] for r in H)
    print('appearances',len(P),'starts',len(S),'sub apps',len(SUB),'minutes',mins,'min/start',round(sum(r['minutes'] for r in S)/len(S),1))
    print('unused/absent rows',len(H)-len(P),'| club matches not started',tr['played']-len(S),'| p_start',round(len(S)/tr['played'],3))
    print('starts off <60:',sum(1 for r in S if r['minutes']<60),' off <75:',sum(1 for r in S if r['minutes']<75),' full 90:',sum(1 for r in S if r['minutes']>=90))
    def ptsblock(name,rows):
        n=len(rows)
        if n==0: print(' ',name,'n=0'); return
        p=[r['total_points'] for r in rows]
        k10=sum(x>=10 for x in p);k13=sum(x>=13 for x in p);k15=sum(x>=15 for x in p);k2=sum(x<=2 for x in p)
        print(' %-8s n=%2d mean %.2f sd %.2f median %s max %d | >=10: %d (%.3f) CP90 %s | >=13: %d (%.3f) CP90 %s | >=15: %d | <=2: %d (%.3f)'%(name,n,st.mean(p),st.pstdev(p) if n>1 else 0,st.median(p),max(p),k10,k10/n,cp(k10,n),k13,k13/n,cp(k13,n),k15,k2,k2/n))
        print('    sample sd %.2f | wilson90 p10 %s p13 %s | sorted %s'%(st.stdev(p) if n>1 else 0,wilson(k10,n),wilson(k13,n),sorted(p,reverse=True)))
    ptsblock('starts',S); ptsblock('home st',[r for r in S if r['was_home']]); ptsblock('away st',[r for r in S if not r['was_home']]); ptsblock('all apps',P)
    ptsblock('last6 st',S[-6:])
    print(' top5:',[(r['total_points'],T[r['opponent_team']]['name'],'H' if r['was_home'] else 'A','GW%d'%r['round'],'g%d a%d b%d'%(r['goals_scored'],r['assists'],r['bonus'])) for r in sorted(P,key=lambda r:-r['total_points'])[:5]])
    def f(k,rows=H): return sum(float(r[k]) for r in rows)
    g,a,xg,xa,xgi=f('goals_scored'),f('assists'),f('expected_goals'),f('expected_assists'),f('expected_goal_involvements')
    p90=lambda v,m=mins: round(v*90/m,3)
    print(' totals g %d a %d xg %.2f xa %.2f xgi %.2f | per90 g %s a %s xg %s xa %s xgi %s'%(g,a,xg,xa,xgi,p90(g),p90(a),p90(xg),p90(xa),p90(xgi)))
    L=P[-6:]; lm=sum(r['minutes'] for r in L)
    print(' last6 apps: min %d pts %s g %d a %d xg %.2f xa %.2f xgi %.2f | per90 xg %s xa %s xgi %s'%(lm,[r['total_points'] for r in L],f('goals_scored',L),f('assists',L),f('expected_goals',L),f('expected_assists',L),f('expected_goal_involvements',L),p90(f('expected_goals',L),lm),p90(f('expected_assists',L),lm),p90(f('expected_goal_involvements',L),lm)))
    b=[r['bonus'] for r in P]
    print(' bonus total %d: b1 %d b2 %d b3 %d of %d apps | bps total %d per90 %s'%(sum(b),b.count(1),b.count(2),b.count(3),len(P),f('bps'),p90(f('bps'))))
    print(' yc %d rc %d pen_missed %d og %d cs %d (cs in starts %d)'%(f('yellow_cards'),f('red_cards'),f('penalties_missed'),f('own_goals'),f('clean_sheets'),sum(r['clean_sheets'] for r in S)))
    dc=[r['defensive_contribution'] for r in P]
    print(' defcon total %d per app %.2f per90 %s | >=12 in %d of %d apps (%d of %d starts) | values %s'%(sum(dc),st.mean(dc),p90(sum(dc)),sum(x>=12 for x in dc),len(dc),sum(r['defensive_contribution']>=12 for r in S),len(S),dc))
    print(' bootstrap: pen_order',e['penalties_order'],'dfk_order',e['direct_freekicks_order'],'corners_order',e['corners_and_indirect_freekicks_order'],'pen_missed',e['penalties_missed'],'| bs xg',e['expected_goals'],'xa',e['expected_assists'],'xg90',e['expected_goals_per_90'],'xa90',e['expected_assists_per_90'],'starts',e['starts'],'minutes',e['minutes'],'total_points',e['total_points'],'selected%',e['selected_by_percent'],'form',e['form'])
    print(' history_past (last 3):')
    for s in es['history_past'][-3:]:
        m=s['minutes']
        print('  ',s['season_name'],'min',m,'starts',s.get('starts'),'pts',s['total_points'],'g',s['goals_scored'],'a',s['assists'],'xg',s.get('expected_goals'),'xa',s.get('expected_assists'),'bonus',s['bonus'],'dc',s.get('defensive_contribution'),'| pts/90 %.2f xg90 %.3f xa90 %.3f g90 %.3f a90 %.3f'%(s['total_points']*90/m,float(s.get('expected_goals') or 0)*90/m,float(s.get('expected_assists') or 0)*90/m,s['goals_scored']*90/m,s['assists']*90/m) if m else '')
    nf=[x for x in es['fixtures'] if x['event']==18]
    print(' GW18 fixtures:',[(T[x['team_h']]['name'],T[x['team_a']]['name'],x['kickoff_time'],'home' if x['is_home'] else 'away') for x in nf])
print('='*70)
names={n:[t['id'] for t in bs['teams'] if t['name']==n][0] for n in ('Ipswich Town','Chelsea','Newcastle',"Nott'm Forest")}
for n,tid in names.items():
    r=teamrec(tid)
    sq=[x for x in bs['elements'] if x['team']==tid]
    gk=max([x for x in sq if x['element_type']==1],key=lambda x:x['minutes'])
    xgf=sum(float(x['expected_goals']) for x in sq)
    xgc_all=None
    print('%-14s P%d (H%d A%d) | GF %d (%.2f/m) home %d (%.2f/hm) away %d (%.2f/am) | GA %d (%.2f/m) home %d (%.2f/hm) away %d (%.2f/am) | xGF squad %.2f (%.2f/m) | GK %s min %d xGC %s (%.2f/90, %.2f per club match) GKgc %d'%(n,r['played'],r['home'],r['away'],r['gf_home']+r['gf_away'],(r['gf_home']+r['gf_away'])/r['played'],r['gf_home'],r['gf_home']/max(r['home'],1),r['gf_away'],r['gf_away']/max(r['away'],1),r['ga_home']+r['ga_away'],(r['ga_home']+r['ga_away'])/r['played'],r['ga_home'],r['ga_home']/max(r['home'],1),r['ga_away'],r['ga_away']/max(r['away'],1),xgf,xgf/r['played'],gk['web_name'],gk['minutes'],gk['expected_goals_conceded'],float(gk['expected_goals_conceded'])*90/gk['minutes'],float(gk['expected_goals_conceded'])/r['played'],gk['goals_conceded']))
print([ (f['id'],T[f['team_h']]['name'],T[f['team_a']]['name'],f['kickoff_time'],f['finished']) for f in fx if f['event']==18 and (f['team_h'] in names.values() or f['team_a'] in names.values())])
