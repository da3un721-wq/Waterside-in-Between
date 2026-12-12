# 강아지 메시를 좌우 대칭으로: 가운데(x=0)에서 잘라 한쪽 반을 거울로 복사. 꼬리는 그대로.
import numpy as np,sys
keep=sys.argv[1]   # 'L' = x<0 쪽을 살림, 'R' = x>0 쪽을 살림
o=np.load('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp_orig.npy',allow_pickle=True).item(); v=dict(o['dog'])
Q=v['Q'].copy(); T=v['T'].reshape(-1,3); tail=v['tail']
sg=-1 if keep=='L' else 1
X=Q[:,0]*sg   # 살릴 쪽이 양수가 되게
X[np.abs(X)<1e-5]=0
P=[q for q in Q]; key={}; tris=[]
def cut(a,b):
    k=(min(a,b),max(a,b))
    if k not in key:
        t=X[a]/(X[a]-X[b]); p=Q[a]+(Q[b]-Q[a])*t; p=p.copy(); p[0]=0; key[k]=len(P); P.append(p)
    return key[k]
for tr in T:
    if tail[tr].any(): continue
    ins=[X[i]>=0 for i in tr]
    if all(ins): tris.append(list(tr)); continue
    if not any(ins): continue
    poly=[]
    for k in range(3):
        a,b=tr[k],tr[(k+1)%3]
        if X[a]>=0: poly.append(a)
        if (X[a]>=0)!=(X[b]>=0) and X[a]!=0 and X[b]!=0: poly.append(cut(a,b))
    for k in range(1,len(poly)-1): tris.append([poly[0],poly[k],poly[k+1]])
P=np.array(P)
used=sorted(set(i for t in tris for i in t))
newP=[]; idx={}
for i in used: idx[i]=len(newP); p=P[i].copy(); 
for i in used:
    p=P[i].copy()
    if i<len(Q) and abs(X[i])<1e-5: p[0]=0
    idx[i]=len(newP); newP.append(p)
mir={}
for i in used:
    p=newP[idx[i]]
    if abs(p[0])<1e-6: mir[i]=idx[i]
    else: q=p.copy(); q[0]=-q[0]; mir[i]=len(newP); newP.append(q)
F=[[idx[a],idx[b],idx[c]] for a,b,c in tris]+[[mir[a],mir[c],mir[b]] for a,b,c in tris]
# 꼬리 붙이기
ti=np.where(tail)[0]; tmap={}
for i in ti: tmap[i]=len(newP); newP.append(Q[i].copy())
for tr in T:
    if tail[tr].all(): F.append([tmap[i] for i in tr])
newP=np.array(newP); 
newTail=np.zeros(len(newP),bool); newTail[list(tmap.values())]=True
print('verts',len(Q),'->',len(newP),'tris',len(T),'->',len(F))
v['Q']=newP; v['T']=np.array(F,dtype=np.int64).ravel() if v['T'].ndim==1 else np.array(F,dtype=np.int64); v['tail']=newTail
o['dog']=v; np.save('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp.npy',o,allow_pickle=True)
