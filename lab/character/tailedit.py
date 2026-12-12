import json,struct,numpy as np,heapq
D='/tmp/claude-0/s/656511767775/scratchpad/glb2/'
b=open(D+'all.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+L]); off=20+L; BL=struct.unpack('<I',b[off:off+4])[0]; bin_=b[off+8:off+8+BL]
def acc(i,dt,n):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; return np.frombuffer(bin_,dtype=dt,count=a['count']*n,offset=bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n) if n>1 else np.frombuffer(bin_,dtype=dt,count=a['count'],offset=bv.get('byteOffset',0)+a.get('byteOffset',0))
pr=j['meshes'][0]['primitives'][0]; P=acc(pr['attributes']['POSITION'],np.float32,3).astype(np.float64).copy()
it={5125:np.uint32,5123:np.uint16}[j['accessors'][pr['indices']]['componentType']]; T=acc(pr['indices'],it,1).astype(np.int64).reshape(-1,3)
# 연결 덩어리
key=np.round(P/1e-5).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); par=np.arange(inv.max()+1)
def find(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
for a,b_,c in inv[T]:
    for u,v in ((a,b_),(b_,c)):
        ru,rv=find(u),find(v)
        if ru!=rv: par[ru]=rv
root=np.array([find(x) for x in inv]); comp=root[T[:,0]]
def comp_near(cx,y0,y1,zmax):   # 꼬리 덩어리 찾기: 해당 x 근처, 높이 범위, 몸 뒤쪽
    best=None
    for r in np.unique(comp):
        vs=np.unique(T[comp==r].ravel()); q=P[vs]
        if abs(q[:,0].mean()-cx)<.06 and q[:,1].min()>y0 and q[:,1].max()<y1 and q[:,2].min()<zmax: best=r if best is None or len(vs)>0 else best
    return best
tH=comp_near(-.347,.05,.2,.03); tC=comp_near(.015,.0,.2,-.1); tD=comp_near(.361,.03,.2,-.1)
print('tails',tH,tC,tD)
vH=np.unique(T[comp==tH].ravel()); vC=np.unique(T[comp==tC].ravel()); vD=np.unique(T[comp==tD].ravel())
rootpt=lambda vs:P[vs][np.argmax(P[vs][:,2])]    # 몸에 가장 가까운 끝(뒤 → 앞으로 가장 앞쪽 z)
print('human tail root',rootpt(vH).round(3),'dog tail root',rootpt(vD).round(3))
# 1) 강아지: 원래 꼬리를 지우고 사람 꼬리를 강아지 꼬리 뿌리 자리로 옮겨 붙임
shift=rootpt(vD)-rootpt(vH)
keep=(comp!=tD)
# 발 밑 받침대(얇은 원판) 빼기: 높이 0.03 아래에만 있고 폭이 넓은 덩어리
for r in np.unique(comp):
    q=P[np.unique(T[comp==r].ravel())]
    if q[:,1].max()<.03 and np.ptp(q[:,0])>.15: keep&=(comp!=r); print('remove base', r)
newP=P.copy(); newP[vH]=P[vH]+shift         # 사람 꼬리 점을 강아지 쪽으로 (사람에게서는 사라짐)
T2=T[keep]
# 2) 고양이 꼬리 절반: 뿌리에서 메시를 따라 잰 거리 t로 중심선을 만들고, 각 단면을 t/2 위치로 당김 (굵기 · 끝 모양 유지)
vs=vC; idx={v:i for i,v in enumerate(vs)}; adj=[[] for _ in vs]
for tri in T[comp==tC]:
    for a,b_ in ((tri[0],tri[1]),(tri[1],tri[2]),(tri[2],tri[0])):
        ia,ib=idx[a],idx[b_]; d=np.linalg.norm(P[a]-P[b_]); adj[ia].append((ib,d)); adj[ib].append((ia,d))
# 같은 위치 중복 점 잇기
kq=key[vs]; from collections import defaultdict; grp=defaultdict(list)
for i,k in enumerate(map(tuple,kq)): grp[k].append(i)
for g in grp.values():
    for a in g:
        for b_ in g:
            if a!=b_: adj[a].append((b_,0.))
zmax=P[vs][:,2].max(); src=[i for i in range(len(vs)) if P[vs[i]][2]>zmax-.012]
dist=np.full(len(vs),np.inf); h=[]
for s in src: dist[s]=0; heapq.heappush(h,(0.,s))
while h:
    d,u=heapq.heappop(h)
    if d>dist[u]: continue
    for w,c in adj[u]:
        if d+c<dist[w]: dist[w]=d+c; heapq.heappush(h,(d+c,w))
Lmax=dist.max(); nb=24; edges=np.linspace(0,Lmax,nb+1); cen=[]
for k in range(nb):
    m=(dist>=edges[k])&(dist<=edges[k+1]); cen.append(P[vs][m].mean(0) if m.any() else cen[-1])
cen=np.array(cen); mids=(edges[:-1]+edges[1:])/2
C=lambda t: np.array([np.interp(t,mids,cen[:,k]) for k in range(3)]).T
TARGET=0.10   # 고양이 꼬리 길이 (뿌리~끝)
# 고양이 꼬리를 새로 만듦: 원래 꼬리 중심선의 처음 0.10만 따라가는 매끈한 통 + 둥근 끝 (원래 꼬리 덩어리는 지움)
pc=P[vs]; off=np.linalg.norm(pc-C(dist),axis=1)
rad=lambda t: float(np.median(off[np.abs(dist-t)<.02])) if (np.abs(dist-t)<.02).any() else .011
r0=rad(.02); r1=min(r0,rad(TARGET))*.95
NS=7; RINGS=8; tc=TARGET-r1                     # 몸통 부분은 tc까지, 그 뒤는 반구
ts=np.linspace(-.008,tc,RINGS)                   # 뿌리는 몸 안쪽으로 조금 묻음
def cpt(t):
    if t>=0: return C(np.array([t]))[0]
    d=C(np.array([.004]))[0]-C(np.array([0.]))[0]; return C(np.array([0.]))[0]+d/ (np.linalg.norm(d)+1e-9)*t
Q0=cpt(0.); Q2=cpt(tc); Qm=2*cpt(tc/2)-(Q0+Q2)/2        # 원래 꼬리 흐름을 따르는 부드러운 곡선 하나 (꺾임 없이)
bez=lambda u: (1-u)**2*Q0+2*(1-u)*u*Qm+u**2*Q2
d0=Q0-bez(.05); d0/=np.linalg.norm(d0)
WAVE=.013   # 물결 크기 (꼬리 굵기쯤)
dirT=Q2-Q0; dirT/=np.linalg.norm(dirT); lat=np.cross(dirT,np.array([0,0,1.])); lat=lat/np.linalg.norm(lat) if np.linalg.norm(lat)>1e-6 else np.array([1.,0,0])
wav=lambda u: WAVE*np.sin(2*np.pi*u)*min(1,u/.18)*(1-.3*u)      # S자 물결 한 번 (뿌리 쪽은 0에서 시작)
ts=np.linspace(-.008,tc,14)                                     # 고리를 늘려 곡선을 매끈하게
RINGS=len(ts)
pts=np.array([bez(t/tc)+lat*wav(t/tc) if t>=0 else Q0+d0*(-t) for t in ts])
tan=np.gradient(pts,axis=0); tan/=np.linalg.norm(tan,axis=1,keepdims=True)
ref=np.array([1.,0,0]); u=np.cross(tan[0],ref); u/=np.linalg.norm(u); frames=[]
for k in range(RINGS):                           # 평행 이동 프레임 (꼬리가 비틀리지 않게)
    u=u-np.dot(u,tan[k])*tan[k]; u/=np.linalg.norm(u); w=np.cross(tan[k],u); frames.append((u.copy(),w))
NV=[]; NT=[]
for k in range(RINGS):
    rr=r0+(r1-r0)*max(0,ts[k])/tc; uu,ww=frames[k]
    for a in range(NS): ang=a/NS*2*np.pi; NV.append(pts[k]+rr*(np.cos(ang)*uu+np.sin(ang)*ww))
caps=[.45,.8]                                     # 둥근 끝: 반구 링 2개 + 꼭짓점
uu,ww=frames[-1]
for c in caps:
    th=c*np.pi/2; cc0=pts[-1]+tan[-1]*r1*np.sin(th)
    for a in range(NS): ang=a/NS*2*np.pi; NV.append(cc0+r1*np.cos(th)*(np.cos(ang)*uu+np.sin(ang)*ww))
NV.append(pts[-1]+tan[-1]*r1)
NR=RINGS+len(caps)
for k in range(NR-1):
    for a in range(NS):
        i0=k*NS+a; i1=k*NS+(a+1)%NS; j0=(k+1)*NS+a; j1=(k+1)*NS+(a+1)%NS; NT+= [[i0,j0,i1],[i1,j0,j1]]
tip=len(NV)-1
for a in range(NS): NT.append([(NR-1)*NS+a,tip,(NR-1)*NS+(a+1)%NS])
base=len(newP); newP=np.vstack([newP,np.array(NV)]); NT=np.array(NT)+base
# 바깥을 향하게 면 방향 맞추기
cc=newP[NT].mean(1); fnv=np.cross(newP[NT[:,1]]-newP[NT[:,0]],newP[NT[:,2]]-newP[NT[:,0]])
T2=T[keep&(comp!=tC)]
probe=newP[NT[0]].mean(0)-pts[0]; 
if np.dot(fnv[0],probe)<0: NT=NT[:,[0,2,1]]
T2=np.vstack([T2,NT])
print('cat tail rebuilt: length %.3f, radius %.4f -> %.4f, rings %d x %d'%(TARGET,r0,r1,NR,NS))
# 노멀 다시 계산
fn=np.cross(newP[T2[:,1]]-newP[T2[:,0]],newP[T2[:,2]]-newP[T2[:,0]]); N=np.zeros_like(newP)
for k in range(3): np.add.at(N,T2[:,k],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
# 안 쓰는 점 정리 후 GLB 쓰기
used=np.unique(T2.ravel()); remap=-np.ones(len(newP),int); remap[used]=np.arange(len(used)); Pp=newP[used].astype(np.float32); Nn=N[used].astype(np.float32); Ii=remap[T2].astype(np.uint32).ravel()
blob=Pp.tobytes()+Nn.tobytes()+Ii.tobytes(); pad=(4-len(blob)%4)%4; blob+=b'\0'*pad
nv=len(Pp); gj={'asset':{'version':'2.0','generator':'Tripo + Claude (tail edit)'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'characters','mesh':0}],
 'meshes':[{'name':'characters','primitives':[{'attributes':{'POSITION':0,'NORMAL':1},'indices':2,'material':0}]}],'materials':[{'name':'base','pbrMetallicRoughness':{'baseColorFactor':[.9,.87,.82,1],'metallicFactor':0,'roughnessFactor':.9}}],
 'buffers':[{'byteLength':len(blob)}],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':nv*12,'target':34962},{'buffer':0,'byteOffset':nv*12,'byteLength':nv*12,'target':34962},{'buffer':0,'byteOffset':nv*24,'byteLength':len(Ii)*4,'target':34963}],
 'accessors':[{'bufferView':0,'componentType':5126,'count':nv,'type':'VEC3','min':Pp.min(0).tolist(),'max':Pp.max(0).tolist()},{'bufferView':1,'componentType':5126,'count':nv,'type':'VEC3'},{'bufferView':2,'componentType':5125,'count':len(Ii),'type':'SCALAR'}]}
js=json.dumps(gj).encode(); js+=b' '*((4-len(js)%4)%4)
out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob
open(D+'characters_edited.glb','wb').write(out)
json.dump({'p':Pp.ravel().round(5).tolist(),'i':Ii.tolist()},open('/tmp/claude-0/s/656511767775/scratchpad/lab/edited.json','w'))
print('verts',nv,'tris',len(Ii)//3)
