import sys,re,subprocess,os
W,N=sys.argv[1:3]; q=W+'/qa/'; L=open(q+'qa_full.js',encoding='utf-8').read().split('\n')
sec='';out=[];body=[];pre=[]
i=0
def take(i):  # statement from line i until it parses
    for j in range(i,min(i+40,len(L))):
        t='\n'.join(L[i:j+1]); open('/tmp/_t%d.js'%os.getpid(),'w').write('(async()=>{'+t+'\n})')
        if subprocess.run(['node','--check','/tmp/_t%d.js'%os.getpid()],capture_output=True).returncode==0: return j
    return i
i=11
while i<len(L):
    l=L[i]
    if l.startswith('// ===== '): sec=re.split(r'[. ]',l[9:])[0] if not l.startswith('// ===== AC-') else l[9:].split('.')[0]
    if l.startswith('await b.close();'): break
    if sec==N: body.append(l); i+=1; continue
    m=re.match(r'const (\w+)=(?!await)',l)
    if m and i>290 and not body:
        j=take(i); pre+=L[i:j+1]; i=j+1; continue
    i+=1
src='\n'.join(L[:11]+pre+body)+'''
await b.close();R.filter(x=>!x.ok).forEach(x=>console.log("FAIL "+x.name.slice(0,140)+"\\n   -> "+String(x.detail).slice(0,900)));console.log("RESULT",R.filter(x=>x.ok).length+"/"+R.length);})().catch(e=>{console.log("CRASH",e.stack);process.exit(2);});'''
f=q+'_p2_'+N+'.js'; open(f,'w').write(src)
subprocess.run(['cp',W+'/dist/ComebackBlueprint.html',q])
try: r=subprocess.run(['node',f],cwd=q,env=dict(os.environ,TZ='Africa/Johannesburg'),capture_output=True,text=True,timeout=1200); print('== '+N+'\n'+r.stdout+r.stderr[:500])
except subprocess.TimeoutExpired: print('== '+N+' TIMEOUT')
os.remove(f)
