# 강아지 머리(귀 제외)를 고양이 머리 모양으로: 원본에서 머리·귀가 따로 떨어진 덩어리라, 강아지 머리 덩어리를 고양이 머리 덩어리로 바꾸고 귀는 새 머리의 같은 자리로 옮김
import numpy as np, json
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
SC=.719/.758   # rig3 에서 강아지를 통째로 줄이는 비율 (고양이 어깨선 기준). 최종 크기에서 고양이 머리와 같게 하려고 미리 나눠 둠
o=np.load('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp_jaw.npy',allow_pickle=True).item()
def comps(v):
    Q=v['Q']; T=v['T'].reshape(-1,3); key={}; rep=np.array([key.setdefault(tuple(np.round(q,5)),i) for i,q in enumerate(Q)])
    e=rep[np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])]; A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(Q),len(Q)))
    return connected_components(A,directed=False)[1][rep]
def pick(v,lab):
    Q=v['Q']; out={}
    for c in np.unique(lab):
        m=lab==c; y0,y1=Q[m,1].min(),Q[m,1].max(); x0,x1=Q[m,0].min(),Q[m,0].max()
        if y0>.6 and x0<-.05 and x1>.05: out['skull']=m
        elif y0>.85 and (x1<.02 or x0>-.02): out.setdefault('ears',[]).append(m)
    return out
cat,dog=o['cat'],dict(o['dog'])
cl=comps(cat); dl=comps(dog); C=pick(cat,cl); D=pick(dog,dl)
Qc,Qd=cat['Q'],dog['Q']; cs,ds=C['skull'],D['skull']
bb=lambda P: (P.min(0),P.max(0))
c0,c1=bb(Qc[cs]); d0,d1=bb(Qd[ds])
def tf(P):   # 고양이 좌표 → 강아지(정규화) 좌표: 크기는 최종에서 같게(÷SC), 머리 밑면(목에 꽂히는 높이)과 앞뒤 가운데를 강아지 머리에 맞춤
    P=P.copy(); P[:,0]=P[:,0]/SC; P[:,1]=(P[:,1]-c0[1])/SC+d0[1]; P[:,2]=(P[:,2]-(c0[2]+c1[2])/2)/SC+(d0[2]+d1[2])/2; return P
newS=tf(Qc[cs]); n0,n1=bb(newS)
# 새 머리를 좌우 대칭으로 (강아지 몸은 대칭)
M=newS*[-1,1,1]; j=np.array([np.argmin(np.linalg.norm(M-p,axis=1)) for p in newS]); newS=(newS+M[j])/2
# 귀: 붙는 자리(귀 위쪽·안쪽 점들 평균)를 옛 머리 상자 → 새 머리 상자 비율로 옮김
Qn=Qd.copy()
for em in D['ears']:
    E=Qd[em]; top=E[E[:,1]>np.percentile(E[:,1],75)]; a=top[np.argsort(np.abs(top[:,0]))[:max(3,len(top)//2)]].mean(0)
    na=(a-(d0+d1)/2)/((d1-d0)/2); b=(n0+n1)/2+na*(n1-n0)/2; Qn[em]+=b-a
    print('귀 이동',np.round(b-a,3))
# 메시 다시 조립: 강아지 머리 덩어리 빼고 + 고양이 머리 덩어리
keep=~ds; idx=-np.ones(len(Qd),int); idx[keep]=np.arange(keep.sum())
T=dog['T'].reshape(-1,3); T=T[keep[T].all(1)]; T=idx[T]
ci=-np.ones(len(Qc),int); ci[cs]=np.arange(cs.sum())+keep.sum(); Tc=cat['T'].reshape(-1,3); Tc=ci[Tc[cs[Tc].all(1)]]
dog['Q']=np.concatenate([Qn[keep],newS]); dog['T']=np.concatenate([T,Tc]).astype(np.int64); dog['tail']=np.concatenate([dog['tail'][keep],np.zeros(cs.sum(),bool)])
o['dog']=dog; np.save('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp.npy',o,allow_pickle=True)
# 얼굴 투영용 두개골 타원체: 고양이 값을 같은 변환으로
P=json.load(open('/tmp/claude-0/s/656511767775/scratchpad/face/proj.json')); e=P['cat']['e3']
cc=tf(np.array([[0,e['cy'],e['cz']]]))[0]; P['dog']['e3']=dict(cy=float(cc[1]),ry=e['ry']/SC,cz=float(cc[2]),rz=e['rz']/SC,rx=e['rx']/SC)
json.dump(P,open('/tmp/claude-0/s/656511767775/scratchpad/face/proj.json','w'),indent=1)
print('옛 머리',np.round(d0,3),np.round(d1,3),'새 머리',np.round(n0,3),np.round(n1,3),'verts',len(dog['Q']))
