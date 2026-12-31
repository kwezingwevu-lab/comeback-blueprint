# Builds pages/xi_all.json: one row a player with the two line-up pages' start chances beside the model's season rate.
# Needs in $GW_WORK: raw/bootstrap-static.json (the game's feed) and pages/ with the two pages as saved text (see README.md).
import json,re,unicodedata,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
FPL=os.environ.get('FPL_DIR') or os.path.abspath(os.path.join(HERE,'..','..'))
WORK=os.environ.get('GW_WORK') or '/tmp/gw_wildcard'
RAW=os.path.join(WORK,'raw')+'/'; PG=os.path.join(WORK,'pages')+'/'; D=os.path.join(FPL,'data')+'/'
b=json.load(open(RAW+'bootstrap-static.json'))
tshort={t['id']:t['short_name'] for t in b['teams']}
def norm(s):
    s=unicodedata.normalize('NFKD',s); s=''.join(c for c in s if not unicodedata.combining(c))
    s=s.replace('ø','o').replace('Ø','O').replace('ı','i').replace('đ','d').replace('Đ','D').replace('ł','l').replace('ß','ss').replace('æ','ae').replace('þ','th').replace('ð','d')
    return re.sub(r'[^a-z0-9 ]','',s.lower().replace('-',' ').replace("'",'').replace('.',' ')).strip()
els=b['elements']
byclub={}
for e in els: byclub.setdefault(tshort[e['team']],[]).append(e)
FFP_CLUB={'Arsenal':'ARS','Aston Villa':'AVL','Bournemouth':'BOU','Brentford':'BRE','Brighton':'BHA','Chelsea':'CHE','Coventry':'COV','Crystal Palace':'CRY','Everton':'EVE','Fulham':'FUL','Hull':'HUL','Ipswich':'IPS','Leeds':'LEE','Liverpool':'LIV','Man City':'MCI','Man Utd':'MUN','Newcastle':'NEW','Nottingham Forest':'NFO','Sunderland':'SUN','Tottenham':'TOT'}
LXI_CLUB={'Hull City':'HUL','Leeds United':'LEE','Tottenham Hotspur':'TOT','Brighton & Hove Albion':'BHA','Everton':'EVE','Manchester City':'MCI','Coventry City':'COV','Brentford':'BRE','Crystal Palace':'CRY','AFC Bournemouth':'BOU','Fulham':'FUL','Arsenal':'ARS','Manchester United':'MUN','Sunderland':'SUN','Newcastle United':'NEW','Nottingham Forest':'NFO','Aston Villa':'AVL','Liverpool':'LIV','Ipswich Town':'IPS','Chelsea':'CHE'}
assert set(FFP_CLUB.values())==set(tshort.values())==set(LXI_CLUB.values())
out={}; unmatched=[]
# FFP
ffp=json.load(open(PG+'ffp_rows.json'))
for club,dd in ffp.items():
    code=FFP_CLUB[club]
    for cell,pos,mins,pct in dd['rows']:
        c=norm(re.sub(r'(Doubt|Injured|Suspended|Out|Unavailable)$','',cell.strip()))
        best=None
        for e in byclub[code]:
            w=norm(e['web_name'])
            if w and c.endswith(w) and (best is None or len(w)>len(norm(best['web_name']))): best=e
        if best is None:
            # fallback: full-name start
            for e in byclub[code]:
                fn=norm(e['first_name']+' '+e['second_name'])
                if c.startswith(fn) or fn.startswith(c[:max(6,len(c)//2)]): best=e; break
        if best is None: unmatched.append(('FFP',club,cell,pct)); continue
        r=out.setdefault(best['id'],{}); 
        if 'ffp' in r: unmatched.append(('FFP-dup',club,cell,pct,best['web_name']))
        r['ffp']=int(pct)/100; r['ffp_mins17']=int(mins); r['ffp_cell']=cell
# LXI
md=json.load(open(PG+'lxi.json'))['markdown']
parts=re.split(r'\n### \[',md)
POSC='GK|LWB|RWB|LCB|RCB|CB|LB|RB|CDM|DM|LCM|RCM|CM|LAM|RAM|CAM|AM|LM|RM|LW|RW|ST|CF|SS|LF|RF|SW'
for part in parts[1:]:
    m=re.match(r'([^\]]+)\]',part)
    club=m.group(1)
    if club not in LXI_CLUB: continue
    code=LXI_CLUB[club]
    rows=[]
    for mm in re.finditer(r'^(\d+)%(.+?)(?:'+POSC+r') · (\d+)′',part,flags=re.M): rows.append((mm.group(2).strip(),int(mm.group(1)),int(mm.group(3)),'xi'))
    for mm in re.finditer(r'^- (\d+)% (.+?) (?:GK|DEF|MID|FWD) · (\d+)′',part,flags=re.M): rows.append((mm.group(2).strip(),int(mm.group(1)),int(mm.group(3)),'next'))
    for mm in re.finditer(r'^- OUT (.+)$',part,flags=re.M):
        tk=mm.group(1).strip().split()
        for k in range(min(4,len(tk)),1,-1):
            nm=' '.join(tk[:k]); tt=set(norm(nm).split()); ok=False
            for e in byclub[code]:
                ft=set(norm(e['first_name']+' '+e['second_name']).split())|set(norm(e['web_name']).split())
                if tt<=ft: ok=True; break
            if ok: rows.append((nm,0,0,'out:'+' '.join(tk[k:])[:40])); break
    for name,pct,mins,kind in rows:
        if name=='Yéremi Pino': name='Yeremy Pino Santos'
        if name=='Timur Tuterov': name='Tymur Tutierov'      # LikelyXI's spelling of the game's Tutierov (SUN), unmatched on 31 Dec 2026
        toks=set(norm(name).split()); best=None; bs=0
        for e in byclub[code]:
            ft=set(norm(e['first_name']+' '+e['second_name']).split())|set(norm(e['web_name']).split())
            inter=len(toks&ft); 
            if not inter: continue
            sc=inter/len(toks) + 0.3*inter/len(ft) + (0.5 if norm(e['web_name']) in norm(name) else 0)
            if sc>bs: bs=sc; best=e
        if best is None or bs<0.8:
            unmatched.append(('LXI',club,name,pct,kind,(best or {}).get('web_name'),round(bs,2))); continue
        r=out.setdefault(best['id'],{})
        if 'lxi' in r: unmatched.append(('LXI-dup',club,name,pct,best['web_name']))
        if kind.startswith('out'): r['lxi_out']=kind[4:]
        else: r['lxi']=pct/100; r['lxi_mins']=mins; r['lxi_kind']=kind
        r['lxi_name']=name
si=json.load(open(D+'solver_in.json')); SP={p['id']:p for p in si['players']}
res=[]
for e in els:
    r=out.get(e['id'],{})
    sp=SP.get(e['id'])
    res.append({'id':e['id'],'n':e['web_name'],'t':tshort[e['team']],'p':e['element_type'],'pr':e['now_cost']/10,'status':e['status'],'cop':e['chance_of_playing_next_round'],'news':e['news'],
                'model':sp['start'] if sp else None,'ep':sp['ep'] if sp else None,'yc':e['yellow_cards'],'mins':e['minutes'],'starts':e['starts'],**r})
json.dump(res,open(PG+'xi_all.json','w'),ensure_ascii=False,indent=0)
print('matched ffp',sum(1 for r in res if 'ffp' in r),'lxi',sum(1 for r in res if 'lxi' in r),'lxi_out',sum(1 for r in res if 'lxi_out' in r))
print('UNMATCHED',len(unmatched))
for u in unmatched: print('  ',u)
