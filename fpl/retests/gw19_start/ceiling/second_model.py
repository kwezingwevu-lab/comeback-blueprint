# A second model of the same GW18 question, built by an independent reader from the official feed alone (the engine is not
# used): Rogers (40) or Gibbs-White (480). Arguments: start chance of Rogers, start chance of Gibbs-White. Needs numpy.
import json, os, sys, numpy as np
D=os.path.join(os.environ.get('GW_WORK','/tmp/gw19_start'),'')
bs=json.load(open(D+'bootstrap.json')); fx=json.load(open(D+'fixtures.json'))
E={e['id']:e for e in bs['elements']}; T={t['id']:t for t in bs['teams']}
f=lambda x: float(x or 0)
N=400000; rng=np.random.default_rng(20261229)
# ---- teams
gp={t:0 for t in T}; gf={t:0 for t in T}; ga={t:0 for t in T}
for m in fx:
    if m.get('finished') and m['team_h_score'] is not None:
        h,a=m['team_h'],m['team_a']; gp[h]+=1; gp[a]+=1
        gf[h]+=m['team_h_score']; ga[h]+=m['team_a_score']; gf[a]+=m['team_a_score']; ga[a]+=m['team_h_score']
xgf={t:0.0 for t in T}; gk={}
for e in bs['elements']:
    xgf[e['team']]+=f(e.get('expected_goals'))
    if e['element_type']==1 and e['minutes']>gk.get(e['team'],(0,0))[0]:
        gk[e['team']]=(e['minutes'],f(e.get('expected_goals_conceded')),e['web_name'])
xgf_pm={t:xgf[t]/max(gp[t],1) for t in T}
xga_pm={t:gk[t][1]/(gk[t][0]/90) for t in T}
gf_pm={t:gf[t]/max(gp[t],1) for t in T}; ga_pm={t:ga[t]/max(gp[t],1) for t in T}
L_xg=np.mean(list(xgf_pm.values())); L_xga=np.mean(list(xga_pm.values())); L_g=np.mean(list(gf_pm.values()))
W=0.7  # weight on xG-based strength vs actual goals
att={t:W*xgf_pm[t]/L_xg+(1-W)*gf_pm[t]/L_g for t in T}
dfn={t:W*xga_pm[t]/L_xga+(1-W)*ga_pm[t]/L_g for t in T}
HOME,AWAY=1.10,0.90
def match_xg(home,away):
    return L_g*att[home]*dfn[away]*HOME, L_g*att[away]*dfn[home]*AWAY
# league ratios goals/xG and assists/xA
tg=sum(e['goals_scored'] for e in bs['elements']); txg=sum(f(e.get('expected_goals')) for e in bs['elements'])
ta=sum(e['assists'] for e in bs['elements']); txa=sum(f(e.get('expected_assists')) for e in bs['elements'])
RG,RA=tg/txg,ta/txa
# midfielder prior (>=600 min)
mids=[e for e in bs['elements'] if e['element_type']==3 and e['minutes']>=600]
mm=sum(e['minutes'] for e in mids)/90
P_XG=sum(f(e['expected_goals']) for e in mids)/mm; P_XA=sum(f(e['expected_assists']) for e in mids)/mm
K=4.0  # shrink weight in 90s
PEN_RATE=0.13; PEN_CONV=0.78; PEN_XG=0.79
ev18=[m for m in fx if m.get('event')==18]
def fixture_for(team):
    for m in ev18:
        if team in (m['team_h'],m['team_a']): return m
print('LEAGUE: goals/team/match %.3f xG/team/match %.3f goals/xG %.3f assists/xA %.3f mid prior xG90 %.3f xA90 %.3f'%(L_g,L_xg,RG,RA,P_XG,P_XA))
def load(pid):
    e=E[pid]; s=json.load(open(D+'e%d.json'%pid)); h=[r for r in s['history']]
    return e,s,h
def rates(rows, extra=None):
    mins=sum(r['minutes'] for r in rows); xg=sum(f(r['expected_goals']) for r in rows); xa=sum(f(r['expected_assists']) for r in rows)
    if extra: mins+=extra[0]; xg+=extra[1]; xa+=extra[2]
    return mins,xg,xa
def build(pid, mode='season', pens=True, xg_mult=1.0, verbose=False):
    e,s,h=load(pid); team=e['team']; m=fixture_for(team)
    home,away=m['team_h'],m['team_a']; hx,ax=match_xg(home,away)
    tx,ox=(hx,ax) if team==home else (ax,hx)
    tx*=xg_mult
    played=[r for r in h if r['minutes']>0]
    if mode=='last6': rows=played[-6:]; extra=None
    elif mode=='pooled':
        hp=s.get('history_past') or []; extra=None
        if hp: lp=hp[-1]; extra=(lp['minutes'],f(lp.get('expected_goals')),f(lp.get('expected_assists')))
        rows=played
    else: rows=played; extra=None
    mins,xg,xa=rates(rows,extra); n90=mins/90
    on_pens = pens and e.get('penalties_order')==1
    is_taker = e.get('penalties_order')==1
    pen_xg_removed=0.0
    if is_taker:
        pen_xg_removed=min(PEN_XG*PEN_RATE*n90, 0.5*xg)  # assumed share of his xG that came from penalties
    npxg=xg-pen_xg_removed
    xg90=(npxg+K*P_XG)/(n90+K); xa90=(xa+K*P_XA)/(n90+K)
    scale=(tx/L_g)/(xgf_pm[team]/L_xg)  # relative multiplier: match attack vs season attack, unit-free
    g90=xg90*scale*RG; a90=xa90*scale*RA
    pen90=PEN_RATE*(tx/L_g) if on_pens else 0.0
    starts=[r for r in h if r.get('starts',0)==1]
    smin=np.array([r['minutes'] for r in starts]) if starts else np.array([90])
    s90=sum(r['minutes'] for r in played)/90
    yc90=(sum(r['yellow_cards'] for r in played)+0.15*2)/(s90+2)
    dc=[r.get('defensive_contribution',0) for r in starts if r['minutes']>=60]
    dc_p=(sum(1 for d in dc if d>=12)+0.5)/(len(dc)+3)
    bps=sum(r['bps'] for r in played); G=sum(r['goals_scored'] for r in played); A=sum(r['assists'] for r in played)
    YC=sum(r['yellow_cards'] for r in played)
    base90=(bps-18*G-9*A+3*YC)/s90
    resid=[r['bps']-18*r['goals_scored']-9*r['assists']+3*r['yellow_cards']-base90*r['minutes']/90 for r in starts]
    bsd=float(np.std(resid)) if len(resid)>2 else 6.0
    bonus_ps=sum(r['bonus'] for r in starts)/max(len(starts),1)
    # season-average rates for bonus calibration
    c_g90=xg90*RG; c_a90=xa90*RA; c_pen90=PEN_RATE*(xgf_pm[team]/L_g) if is_taker else 0.0
    P=dict(pid=pid,name=e['web_name'],team=T[team]['name'],opp=T[away if team==home else home]['name'],venue='H' if team==home else 'A',
      tx=tx,ox=ox,g90=g90,a90=a90,pen90=pen90,smin=smin,yc90=yc90,dc_p=dc_p,base90=base90,bsd=bsd,bonus_ps=bonus_ps,
      c_g90=c_g90,c_a90=c_a90,c_pen90=c_pen90,xg90_raw=xg/max(n90,1e-9),xa90_raw=xa/max(n90,1e-9),npxg90=npxg/max(n90,1e-9),xg90=xg90,xa90=xa90,n90=n90,
      season_min=e['minutes'],season_starts=e.get('starts'),G=e['goals_scored'],A=e['assists'],bonus=e['bonus'],bps=e['bps'],yc=e['yellow_cards'],
      pen_order=e.get('penalties_order'),fk_order=e.get('direct_freekicks_order'),status=e.get('status'),news=e.get('news'),cop=e.get('chance_of_playing_next_round'),
      price=e['now_cost']/10,dc_hits=sum(1 for d in dc if d>=12),dc_n=len(dc),team_gp=gp[team],team_xg_pm=xgf_pm[team],
      last6=[(r['round'],r['minutes'],r.get('starts'),r['total_points']) for r in h[-6:]],sel=e.get('selected_by_percent'))
    return P
def sim(P,p_start,T3=None,calib=False,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    start=r.random(N)<p_start
    mins=np.where(start, r.choice(P['smin'],N), np.where(r.random(N)<0.5, r.integers(10,36,N), 0))
    fr=mins/90.0
    g90,a90,pen90=(P['c_g90'],P['c_a90'],P['c_pen90']) if calib else (P['g90'],P['a90'],P['pen90'])
    g=r.poisson(g90*fr); a=r.poisson(a90*fr)
    pen=r.random(N)<pen90*fr; pg=pen&(r.random(N)<PEN_CONV); pm=pen&~pg
    ox=1.25 if calib else P['ox']
    cs=(mins>=60)&(r.poisson(ox*fr)==0)
    yc=r.random(N)<P['yc90']*fr
    dc=(mins>=60)&(r.random(N)<P['dc_p']*np.minimum(1,mins/90.0))
    G=g+pg
    bps=P['base90']*fr+r.normal(0,P['bsd'],N)*np.sqrt(np.maximum(fr,0.01))+18*G+9*a-3*yc-6*pm
    if T3 is None: return bps
    bonus=np.where(bps>=T3,3,np.where(bps>=T3-6,2,np.where(bps>=T3-11,1,0)))*(mins>0)
    pts=np.where(mins>=60,2,np.where(mins>0,1,0))+5*G+3*a+cs+bonus-yc-2*pm+2*dc
    return pts,dict(g=G.mean(),a=a.mean(),cs=cs.mean(),bonus=bonus.mean(),dc=dc.mean(),yc=yc.mean(),mins=mins.mean())
def calibrate(P):
    bps=sim(P,1.0,None,calib=True,seed=7)
    lo,hi=15.0,80.0
    for _ in range(40):
        mid=(lo+hi)/2
        b=np.where(bps>=mid,3,np.where(bps>=mid-6,2,np.where(bps>=mid-11,1,0))).mean()
        if b>P['bonus_ps']: lo=mid
        else: hi=mid
    return min(max((lo+hi)/2,24.0),60.0)
def summ(pts):
    return dict(mean=float(pts.mean()),sd=float(pts.std()),p10=float((pts>=10).mean()),p13=float((pts>=13).mean()),p15=float((pts>=15).mean()),p2=float((pts<=2).mean()))
R,GW=40,480
out={}
base={}
for pid in (R,GW):
    P=build(pid); P['T3']=calibrate(P); base[pid]=P
    print('\n== %s (%s %s v %s) price %.1f status %s cop %s news "%s"'%(P['name'],P['team'],P['venue'],P['opp'],P['price'],P['status'],P['cop'],P['news']))
    print(' season: min %d starts %s (team played %d) G %d A %d bonus %d bps %d YC %d pens_order %s fk_order %s'%(P['season_min'],P['season_starts'],P['team_gp'],P['G'],P['A'],P['bonus'],P['bps'],P['yc'],P['pen_order'],P['fk_order']))
    print(' raw xG90 %.3f xA90 %.3f | npxG90(assumed) %.3f | shrunk xG90 %.3f xA90 %.3f | team xG/match %.3f'%(P['xg90_raw'],P['xa90_raw'],P['npxg90'],P['xg90'],P['xa90'],P['team_xg_pm']))
    print(' match: team xG %.3f opp xG %.3f | match g90 %.3f a90 %.3f pen90 %.3f | yc90 %.3f | DC>=12 in %d of %d 60+ starts (p used %.3f) | base bps90 %.1f sd %.1f | bonus/start %.2f T3 %.1f'%(P['tx'],P['ox'],P['g90'],P['a90'],P['pen90'],P['yc90'],P['dc_hits'],P['dc_n'],P['dc_p'],P['base90'],P['bsd'],P['bonus_ps'],P['T3']))
    print(' start minutes: n %d mean %.1f share<60 %.2f | last6 (round,min,start,pts): %s'%(len(P['smin']),P['smin'].mean(),(P['smin']<60).mean(),P['last6']))
PS={R:[0.83,0.90,0.98,1.0],GW:[0.88,0.90,0.95,1.0]}
store={}
for pid in (R,GW):
    P=base[pid]
    for ps in PS[pid]:
        pts,c=sim(P,ps,P['T3']); s=summ(pts); store[(pid,ps)]=pts
        out['%s_p%.2f'%(P['name'],ps)]={**s,**c}
        print('%-12s p_start %.2f mean %.2f sd %.2f P10+ %.4f P13+ %.4f P15+ %.4f P<=2 %.4f | E[g] %.3f E[a] %.3f CS %.3f bonus %.2f dc %.3f min %.1f'%(P['name'],ps,s['mean'],s['sd'],s['p10'],s['p13'],s['p15'],s['p2'],c['g'],c['a'],c['cs'],c['bonus'],c['dc'],c['mins']))
print('\nHEAD TO HEAD (independent):')
for pr,pg in ((0.83,0.88),(0.90,0.90),(0.90,0.95),(0.90,0.88),(0.98,0.95),(1.0,1.0)):
    a=store[(R,pr)]; b=rng.permutation(store[(GW,pg)])
    print(' Rogers %.2f v MGW %.2f: P(MGW>R) %.4f P(R>MGW) %.4f tie %.4f'%(pr,pg,(b>a).mean(),(a>b).mean(),(a==b).mean()))
    out['h2h_%.2f_%.2f'%(pr,pg)]=dict(gw=float((b>a).mean()),r=float((a>b).mean()),tie=float((a==b).mean()))
CR,CG=float(sys.argv[1]) if len(sys.argv)>1 else 0.90, float(sys.argv[2]) if len(sys.argv)>2 else 0.95
print('\nSENSITIVITY at central p_start Rogers %.2f MGW %.2f'%(CR,CG))
sens={'base':{}, 'no_pens':dict(pens=False),'away_xg_+20%':dict(xg_mult=1.2),'away_xg_-20%':dict(xg_mult=0.8),'last6':dict(mode='last6'),'pooled_prev_season':dict(mode='pooled')}
for k,kw in sens.items():
    row={}
    for pid,ps in ((R,CR),(GW,CG)):
        P=build(pid,**kw); P['T3']=base[pid]['T3']
        pts,c=sim(P,ps,P['T3']); row[pid]=summ(pts); row[pid]['xg90']=P['xg90']; row[pid]['xa90']=P['xa90']
    r,g=row[R],row[GW]
    print(' %-20s Rogers mean %.2f P10 %.4f P13 %.4f (xG90 %.2f xA90 %.2f) | MGW mean %.2f P10 %.4f P13 %.4f (xG90 %.2f xA90 %.2f) | dP10 %+.4f dP13 %+.4f'%(k,r['mean'],r['p10'],r['p13'],r['xg90'],r['xa90'],g['mean'],g['p10'],g['p13'],g['xg90'],g['xa90'],g['p10']-r['p10'],g['p13']-r['p13']))
    out['sens_'+k]=row
# cross: Rogers +20 vs MGW -20
# flip search: scale MGW attacking rates until P10 equal
P=build(GW); P['T3']=base[GW]['T3']; tgt=summ(store[(R,CR)] if (R,CR) in store else sim(base[R],CR,base[R]['T3'])[0])
for mult in (1.0,0.9,0.8,0.7,0.6,0.5):
    Q=dict(P); Q['g90']=P['g90']*mult; Q['a90']=P['a90']*mult; Q['pen90']=P['pen90']*mult
    s=summ(sim(Q,CG,Q['T3'])[0]); print(' MGW attacking rates x%.1f: mean %.2f P10 %.4f P13 %.4f (Rogers base P10 %.4f P13 %.4f)'%(mult,s['mean'],s['p10'],s['p13'],tgt['p10'],tgt['p13']))
for ps in (0.95,0.88,0.80,0.70,0.60,0.50):
    s=summ(sim(base[GW],ps,base[GW]['T3'])[0]); print(' MGW p_start %.2f: mean %.2f P10 %.4f P13 %.4f'%(ps,s['mean'],s['p10'],s['p13']))
for pr in (0.0,0.05,0.10,0.13,0.16,0.20):
    PEN_RATE=pr
    Q=build(GW); Q['T3']=base[GW]['T3']; s2=summ(sim(Q,CG,Q['T3'])[0])
    print(' pen rate/team/match %.2f: MGW mean %.2f P10 %.4f P13 %.4f P15 %.4f (npxG90 shrunk %.3f)'%(pr,s2['mean'],s2['p10'],s2['p13'],s2['p15'],Q['xg90']))
PEN_RATE=0.13
for mlt in (0.7,0.8,0.9,1.0):
    Q=build(R,xg_mult=mlt); Q['T3']=base[R]['T3']; s2=summ(sim(Q,CR,Q['T3'])[0])
    print(' Chelsea match xG x%.1f (=%.2f): Rogers mean %.2f P10 %.4f P13 %.4f'%(mlt,Q['tx'],s2['mean'],s2['p10'],s2['p13']))
for mlt in (1.0,1.1,1.2,1.3,1.4):
    Q=build(GW,xg_mult=mlt); Q['T3']=base[GW]['T3']; s2=summ(sim(Q,CG,Q['T3'])[0])
    print(' Forest match xG x%.1f (=%.2f): MGW mean %.2f P10 %.4f P13 %.4f'%(mlt,Q['tx'],s2['mean'],s2['p10'],s2['p13']))
json.dump(out,open(D+'second_model.json','w'),indent=1,default=float)
print('\nTEAMS in the two fixtures:')
for pid in (R,GW):
    t=E[pid]['team']; m=fixture_for(t)
    for tt in (m['team_h'],m['team_a']): print('  %-14s gp %d GF/m %.2f GA/m %.2f xGF/m %.2f xGA/m(GK %s) %.2f att %.2f def %.2f'%(T[tt]['name'],gp[tt],gf_pm[tt],ga_pm[tt],xgf_pm[tt],gk[tt][2],xga_pm[tt],att[tt],dfn[tt]))
    print('  kickoff',m.get('kickoff_time'),'home',T[m['team_h']]['name'],'away',T[m['team_a']]['name'])
