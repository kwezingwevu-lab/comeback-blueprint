"""Private single-deadline solve, using only transfers left after protecting GW24."""
import sys,json,numpy as np
from scipy.optimize import Bounds,LinearConstraint,milp
from scipy.sparse import coo_matrix
def solve(d):
 rows=d['pool']; n=len(rows)
 at=lambda field:np.array([p[field] for p in rows])
 old=at('old'); role=at('pos');club=at('team');raw=at('tail');price=at('price');ep=at('ep')
 assert 0<=d['allowed']<=5 and sum(old)==15 and np.isfinite(ep).all() and np.isfinite(raw).all()
 squad=np.arange(n);xi=squad+n;cap=xi+n
 left=[]; right=[]; row=[]; col=[]; val=[]
 def add(indices,co,lo=-np.inf,hi=np.inf):
  row.extend([len(left)]*len(indices));col.extend(indices);val.extend(co);left.append(lo);right.append(hi)
 def count(ids,lo,hi):add(ids,np.ones(len(ids)),lo,hi)
 for p,total in enumerate([2,5,5,3],1):
  same=role==p
  count(squad[same],total,total)
  count(xi[same],[0,1,3,2,1][p],1 if p==1 else total)
  for z in set(raw[old & same]):
   valid=same & (raw+np.where(old,0,5)>=z-1e-8)
   count(squad[valid],sum(old & same & (raw>=z-1e-8)),total)
 for t in set(club):count(squad[club==t],0,3)
 count(xi,11,11);count(cap,1,1)
 for i in range(n):
  add([xi[i],squad[i]],[1,-1],hi=0)
  add([cap[i],xi[i]],[1,-1],hi=0)
 add(squad,price,hi=d['budget']);count(squad[~old],0,d['allowed'])
 upper=np.r_[np.ones(n),at('fit'),at('fit')]
 obj=np.r_[np.zeros(n),ep,ep]
 def run(o):
  a=coo_matrix((val,(row,col)),shape=(len(left),3*n)).tocsc()
  r=milp(o,integrality=np.ones(3*n),bounds=Bounds(0,upper),constraints=LinearConstraint(a,left,right),options={'time_limit':20,'mip_rel_gap':1e-8})
  assert r.success and abs(r.fun-r.mip_dual_bound)<1e-5
  return r
 best=run(-obj)
 add(np.arange(3*n),obj,lo=-best.fun-1e-6)
 neat=run(np.r_[~old,np.zeros(2*n)])
 return {'ids':at('id')[neat.x[:n]>.5].tolist(),'score':-best.fun}
if __name__=='__main__':print(json.dumps(solve(json.load(sys.stdin))))
