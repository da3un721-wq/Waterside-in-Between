import json,struct,numpy as np
D='/tmp/claude-0/s/656511767775/scratchpad/'
b=open(D+'glb2/characters_edited.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+L]); off=20+L; bin_=b[off+8:]
def acc(i,dt,n):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; x=np.frombuffer(bin_,dtype=dt,count=a['count']*n,offset=bv.get('byteOffset',0)+a.get('byteOffset',0)); return x.reshape(-1,n) if n>1 else x
P=acc(0,np.float32,3).astype(float); I=acc(2,np.uint32,1).astype(int).reshape(-1,3)
# 연결 덩어리
key=np.round(P/1e-5).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); par=np.arange(inv.max()+1)
def find(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for a,b_,c in inv[I]:
    for u,v in ((a,b_),(b_,c)):
        ru,rv=find(u),find(v)
        if ru!=rv: par[ru]=rv
root=np.array([find(x) for x in inv])
out={}
for name,(x0,x1) in {'human':(-1,-.17),'cat':(-.17,.17),'dog':(.17,1)}.items():
    tri=I[(P[I].mean(1)[:,0]>x0)&(P[I].mean(1)[:,0]<x1)]; vs=np.unique(tri.ravel()); remap=-np.ones(len(P),int); remap[vs]=np.arange(len(vs))
    Q=P[vs].copy(); T=remap[tri]; R=root[vs]
    # 꼬리 덩어리: 몸 뒤쪽 · 엉덩이 높이의 작은 덩어리
    tail=np.zeros(len(Q),bool)
    for r in np.unique(R):
        m=R==r; q=Q[m]
        if m.sum()<200 and q[:,1].max()<.2 and q[:,2].min()<.04 and np.ptp(q[:,0])<.1: tail|=m
    if name=='human': tail[:]=False
    # 정규화: 발바닥 0, 키 1.30, 몸 가운데 x=0
    body=Q[~tail]; y0=body[:,1].min(); s=1.30/(body[:,1].max()-y0)
    cx=np.median(body[(body[:,1]-y0)*s<.3][:,0]) if True else 0
    Q=(Q-np.array([cx,y0,0]))*s
    zc=np.median(Q[(~tail)&(Q[:,1]>.4)&(Q[:,1]<.7)&(np.abs(Q[:,0])<.1)][:,2]); Q[:,2]-=zc
    out[name]={'Q':Q,'T':T,'tail':tail}
    print(name,'verts',len(Q),'tris',len(T),'tail verts',tail.sum(),'x',Q[:,0].min().round(3),Q[:,0].max().round(3),'z',Q[:,2].min().round(3),Q[:,2].max().round(3))
    # 단면 분석: x 위치마다 세로 높이 (팔 · 몸통 구분)
    for x in [.05,.1,.13,.15,.17,.19,.22,.26,.3,.35,.4]:
        m=(np.abs(np.abs(Q[:,0])-x)<.012)&(Q[:,1]>.5)&(Q[:,1]<1.0)&~tail
        if m.any(): print('   |x|%.2f  y[%.3f %.3f]'%(x,Q[m][:,1].min(),Q[m][:,1].max()))
    for y in [.2,.3,.33,.36,.4,.5,.6,.7,.75,.8,.85,.9]:
        m=(np.abs(Q[:,1]-y)<.012)&~tail
        if m.any(): print('   y%.2f |x|max %.3f'%(y,np.abs(Q[m][:,0]).max()), ' center-gap', bool(((np.abs(Q[m][:,0])<.015)).any()))
np.save(D+'rig2_tmp.npy',out,allow_pickle=True)
