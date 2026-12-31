# planted faults: each in its own copy, run on the parts that should catch it
import subprocess,shutil,os,sys
R='/home/user/comeback-blueprint';S='/tmp/claude-0/s/226702877969/scratchpad';A='src/app_full.js';X='src/demo/ex3d.js'
M=[('destroy keeps context','f',X,'if(x)x.loseContext();}};}\nwindow.EX3D','}};}\nwindow.EX3D'),
('orphan kept','f',A,'if(o&&o.h3&&_demo.h!==o.h3)try{o.h3.destroy();}catch(x){}',''),
('runs hidden','f',A,'const want=_demo.vis&&!document.hidden&&!_demo.user','const want=(_demo.d3||_demo.vis&&!document.hidden)&&!_demo.user'),
('pause lost on redraw','f',A,'user:_demo.user,slow:_demo.slow,form','user:_demo.d3?false:_demo.user,slow:_demo.slow,form'),
('slow lost at swap','f',A,'reduced:_demo.reduced,speed:_demo.slow?.5:1,onPhase:demoPhase,label:label,onLost','reduced:_demo.reduced,speed:1,onPhase:demoPhase,label:label,onLost'),
('drag dead','f',X,'yaw=drag.v-dx*.0105;',''),
('time zero','f',A,'time:old.time(),',''),
('cue dead','f',X,'opts.onPhase(a.phase.cue,a.phase.s,a.rep);',''),
('drawn left running','f',A,'old.destroy();demo3dOn','if(old.canvas.parentNode)old.canvas.remove();demo3dOn'),
('no gear','g',X,'fixed.forEach(function(x){put(x[0],x[1]);});',''),
('asks again','g',A,'_demo.no3=!!(rs&&rs.no3);',''),
('mount leak','g',X,'made.push(cv);',''),
('start swapped','b','tools/none','',''),
('reduced kept','g',A,'&&rs.reduced===reduced','')]
P=[];
for i,(n,part,f,a,b) in enumerate(M):
    if n not in ('slow lost at swap','drawn left running'):continue
    d=f'{S}/mut/{i}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d+'/qa')
    for x in ('src','build.py'):(shutil.copytree if os.path.isdir(f'{R}/{x}') else shutil.copy)(f'{R}/{x}',f'{d}/{x}')
    shutil.copy(f'{R}/qa/qa_full.js',d+'/qa/');os.symlink(f'{R}/node_modules',d+'/node_modules')
    s=open(f'{d}/{f}',encoding='utf-8').read();assert s.count(a)==1,(n,s.count(a));open(f'{d}/{f}','w',encoding='utf-8').write(s.replace(a,b))
    subprocess.run(['python3','build.py'],cwd=d,check=True,stdout=subprocess.DEVNULL);shutil.copy(d+'/dist/ComebackBlueprint.html',d+'/qa/')
    sh=open(S+'/v20.sh').read().replace('R='+R,'R='+d);open(d+'/v.sh','w').write(sh);P.append((n,part,d))
for k in range(0,len(P),5):
    q=[(n,subprocess.Popen(['bash',d+'/v.sh',part],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)) for n,part,d in P[k:k+5]]
    for n,p in q:
        o=p.communicate()[0];print(('caught ' if 'FAIL' in o else 'MISSED ')+n,'|',' '.join(l[5:10] for l in o.splitlines() if l.startswith('FAIL')),o.splitlines()[-1][:60])
shutil.rmtree(S+'/mut')
