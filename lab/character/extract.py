import json,struct,sys,numpy as np
def load(path):
    b=open(path,'rb').read(); L=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+L]); off=20+L; BL=struct.unpack('<I',b[off:off+4])[0]; bin_=b[off+8:off+8+BL]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; ct={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']]; n={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']]
        st=bv.get('byteOffset',0)+a.get('byteOffset',0); arr=np.frombuffer(bin_,dtype=ct,count=a['count']*n,offset=st); return arr.reshape(-1,n) if n>1 else arr
    p=j['meshes'][0]['primitives'][0]; return acc(p['attributes']['POSITION']).astype(np.float64), acc(p['indices']).astype(np.int64).reshape(-1,3), j
for f in sys.argv[1:]:
    P,T,j=load(f'{f}.glb')
    # 같은 위치 점 합치기 → 연결된 덩어리 찾기
    key=np.round(P/1e-5).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
    par=np.arange(inv.max()+1)
    def find(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for a,b,c in inv[T]:
        for u,v in ((a,b),(b,c)):
            ru,rv=find(u),find(v)
            if ru!=rv: par[ru]=rv
    root=np.array([find(x) for x in inv]); comps={}
    for t,tri in enumerate(T): comps.setdefault(root[tri[0]],[]).append(t)
    info=[]
    for r,ts in comps.items():
        vs=np.unique(T[ts].ravel()); q=P[vs]; info.append((q[:,0].mean(),len(ts),q.min(0),q.max(0),r))
    info.sort()
    print('==',f,'components',len(info))
    for cx,n,mn,mx,r in info: print('  cx %.3f tris %d  x[%.3f %.3f] y[%.3f %.3f] z[%.3f %.3f]'%(cx,n,mn[0],mx[0],mn[1],mx[1],mn[2],mx[2]))

def left_figure(f):
    P,T,j=load(f'{f}.glb')
    cen=P[T].mean(1); keep=cen[:,0]<-0.3          # 맨 왼쪽(정면) 모델: 삼각형 중심 x < -0.3
    T2=T[keep]; used=np.unique(T2.ravel()); remap=-np.ones(len(P),int); remap[used]=np.arange(len(used)); Q=P[used].copy(); T2=remap[T2]
    return Q,T2
