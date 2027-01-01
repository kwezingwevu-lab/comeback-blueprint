#!/usr/bin/env python3
"""Packs the exercise text of Free Exercise DB (public domain, The Unlicense) for the exercise finder (K108, 29 Dec 2026).
   python3 -I tools/finder-pack.py <clone of github.com/yuhonas/free-exercise-db>   ->   src/demo/data_finder.js
   Text only: the collection's photographs have no clear owner and are left out. Never edit data_finder.js by hand.
   Row: [name, muscle index, kind (0 exercise, 1 warm-up, 2 stretch), equipment index, level (0 to 2), fits the home kit (0/1), steps]"""
import json,re,sys,zlib,base64,pathlib,subprocess
src=pathlib.Path(sys.argv[1]);d=json.loads((src/'dist/exercises.json').read_text(encoding='utf-8'))
assert 'public domain' in (src/'LICENSE').read_text(encoding='utf-8')
rev=subprocess.run(['git','-C',str(src),'rev-parse','HEAD'],capture_output=True,text=True).stdout.strip()
MUS=['chest','shoulders','biceps','triceps','forearms','traps','lats','middle back','lower back','abdominals','glutes','abductors','quadriceps','adductors','hamstrings','calves','neck']
EQ=['body only','dumbbell','medicine ball','ab roller','barbell','e-z curl bar','cable','machine','kettlebells']
# The home kit is dumbbells, a power bag, a medicine ball, an ab roller and a mat, and no furniture. Any of these words keeps a movement off the home list.
NOT_HOME=re.compile(r"\b(bench(es)?|chairs?|seat|sofa|couch|walls?|box|boxes|step ?up|stairs?|table|towel|door\w*|partner|bars?|barbell|rack|machine|cable|bands?|platform|blocks?|plates?|poles?|post|ledge|stool|rope|belt|exercise ball|stability ball|swiss|kettlebells?|ladder|sled|straps?|desk|pad|object|foam roll\w*|parallel|rings?|counter|broomstick|stick|hyperextension|pull-?up|chin-?up|step|cones?|hurdles?|tire|car|someone|knob|frame|incline|decline|support|toss|throw)\b",re.I)
OFF_HOME={'Dips - Triceps Version','Chest Push (single response)','Medicine Ball Scoop Throw','Kneeling Arm Drill','Standing Long Jump','Body-Up'}
OUT=re.compile(r"\b(bands?|chains?)\b",re.I)
SA=[(r'\bcenter','centre'),(r'\bCenter','Centre'),(r'\bfavor','favour'),(r'\bcolor','colour'),(r'\bstabiliz','stabilis'),(r'\butiliz','utilis'),(r'\bemphasiz','emphasis'),(r'\bmaximiz','maximis'),(r'\bminimiz','minimis'),(r'\bmeter\b','metre'),(r'\bmeters\b','metres')]
rows=[]
for x in d:
    n=x['name'].strip();st=[re.sub(r'\s+',' ',s).strip() for s in x['instructions'] if s.strip()]
    if not st or OUT.search(n): continue
    m=x['primaryMuscles'][0];c=x['category'];e='ab roller' if 'Ab Roller' in n and x['equipment'] in('other','body only') else x['equipment']
    if e not in EQ: continue
    if c=='stretching': k=2 if x['force']=='static' else 1
    elif c in('strength','powerlifting','plyometrics'): k=0
    else: continue
    if m=='neck' and k!=2: continue       # a loaded neck is not something to pick from a list
    t='\n'.join(st)
    for a,b in SA: t=re.sub(a,b,t)
    home=int(e in EQ[:4] and n not in OFF_HOME and not NOT_HOME.search(n+' '+t))
    rows.append([n,MUS.index(m),k,EQ.index(e),['beginner','intermediate','expert'].index(x['level']),home,t])
JUMP={x['name'].strip() for x in d if x['category']=='plyometrics'}   # jumps go last: a lift is what he is looking for first
rows.sort(key=lambda r:(r[1],r[2],r[0] in JUMP,r[4],r[0].lower()))
raw=json.dumps({'m':MUS,'e':EQ,'r':rows},ensure_ascii=False,separators=(',',':')).encode()
z=zlib.compressobj(9,zlib.DEFLATED,-15);b=base64.b64encode(z.compress(raw)+z.flush()).decode()
out=pathlib.Path(__file__).resolve().parent.parent/'src/demo/data_finder.js'
out.write_text('/* Written by tools/finder-pack.py from Free Exercise DB (github.com/yuhonas/free-exercise-db, commit '+rev[:12]+'), exercise text in the public domain (The Unlicense). Text only, no photographs. */\nwindow.FINDER_PACK="'+b+'";\n',encoding='utf-8')
print(len(rows),'movements,',len(raw),'bytes of text,',len(b),'packed; home',sum(r[5] for r in rows))
