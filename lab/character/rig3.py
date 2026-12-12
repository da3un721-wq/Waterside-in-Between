import numpy as np,json
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
o=np.load('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp.npy',allow_pickle=True).item()
BONES=['hips','spine','chest','neck','head','armL','foreL','handL','legL','shinL','footL','armR','foreR','handR','legR','shinR','footR','tail1','tail2','tail3']
BI={b:i for i,b in enumerate(BONES)}
ss=lambda a,b,x: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
out={}
SC={'dog':.719/.758}   # 강아지를 고양이 어깨선(팔 뿌리 위 높이)에 맞춤
for name,v in o.items():
    Q,T,tail=v['Q'],v['T'],v['tail']; n=len(Q)
    Q0=Q
    chin=.78; cro=.32; band=(Q[:,1]>.5)&(Q[:,1]<.74)
    armM=(np.abs(Q[:,0])>.125)&band&~tail
    armY=float(np.median(Q[armM&(np.abs(Q[:,0])>.2)][:,1])); armZ=float(np.median(Q[armM&(np.abs(Q[:,0])>.2)][:,2]))
    band=(np.abs(Q[:,1]-armY)<.1)&(Q[:,1]<chin-.008)   # 팔 높이 기준으로 다시 (강아지는 팔이 조금 높음)
    legM=(Q[:,1]<cro+.02)&~tail; G=Q[legM&(Q[:,1]<.25)&(Q[:,1]>.08)]; lx=float(((G[G[:,0]>0][:,0].min()+G[G[:,0]>0][:,0].max())/2 - (G[G[:,0]<0][:,0].min()+G[G[:,0]<0][:,0].max())/2)/2); lz=float((G[:,2].min()+G[:,2].max())/2)   # 다리 가운데 (안쪽~바깥 중간)
    toeZ=float(Q[legM&(Q[:,1]<.04)][:,2].max())
    z0=float(np.median(Q[(~tail)&(Q[:,1]>.35)&(Q[:,1]<.6)&(np.abs(Q[:,0])<.08)][:,2]))
    J={'hips':[0,cro+.06,z0],'spine':[0,.47,z0],'chest':[0,.6,z0],'neck':[0,.715,z0],'head':[0,chin,z0],'headEnd':[0,1.3,z0]}
    for s,L in [(-1,'L'),(1,'R')]:
        J['arm'+L]=[s*.075,armY+.035,armZ];
        # 어깨 관절을 조금 위로
        J['fore'+L]=[s*.235,armY,armZ];
        J['hand'+L]=[s*.375,armY,armZ]; J['handEnd'+L]=[s*float(np.abs(Q[:,0]).max()),armY,armZ]
        J['leg'+L]=[s*lx,cro+.03,lz]; J['shin'+L]=[s*lx,.17,lz]; J['foot'+L]=[s*lx,.055,lz]; J['toe'+L]=[s*lx,.015,toeZ]
    if tail.any():
        tq=Q[tail]; r0=tq[np.argmax(tq[:,2])]; d=np.linalg.norm(tq-r0,axis=1); dm=d.max()
        pick=lambda f: tq[np.abs(d-f*dm)<dm*.12].mean(0)
        J['tail1']=r0.tolist(); J['tail2']=pick(.35).tolist(); J['tail3']=pick(.7).tolist(); J['tailEnd']=tq[np.argmax(d)].tolist()
    else:
        J['tail1']=[0,.42,z0-.08]; J['tail2']=[0,.38,z0-.1]; J['tail3']=[0,.34,z0-.12]; J['tailEnd']=[0,.3,z0-.14]
    J={k:[float(x) for x in vv] for k,vv in J.items()}
    W=np.zeros((n,len(BONES)))
    def chain(mask, joints, bones, parent=None, w=.03, axis=None):
        # 사슬을 따라 몇 번째 뼈에 속하는지 (가장 가까운 선분), 관절 앞뒤 w 안에서만 두 뼈를 섞음
        idx=np.where(mask)[0]; pts=np.array([J[j] for j in joints])
        for i in idx:
            p=Q[i]; best=None
            for k in range(len(pts)-1):
                a,b_=pts[k],pts[k+1]; ab=b_-a; t=np.clip(np.dot(p-a,ab)/np.dot(ab,ab),0,1); dd=np.linalg.norm(p-(a+ab*t))
                L=np.linalg.norm(ab); 
                if best is None or dd<best[0]: best=(dd,k,t*L,L)
            _,k,along,L=best; wb={bones[k]:1.}
            if k>0 and along<w: f=ss(-w,w,along); wb={bones[k]:f, bones[k-1]:1-f}
            elif k<len(bones)-1 and L-along<w: f=ss(-w,w,-(L-along)); wb={bones[k]:1-f*0+0, }; f2=ss(-w,w,along-L); wb={bones[k]:1-f2, bones[k+1]:f2}
            elif k==0 and parent and along<w: f=ss(-w,w,along); wb={bones[0]:f, parent:1-f}
            for bb,ww in wb.items(): W[i,BI[bb]]+=ww
    # 머리 = 원본에서 따로 떨어진 머리·귀 덩어리 전체 (높이로 자르면 머리 덩어리 일부가 목에 묶여서 고개를 들 때 턱이 늘어남)
    key={}; rep=np.array([key.setdefault(tuple(np.round(q,5)),i) for i,q in enumerate(Q)]); T3=T.reshape(-1,3)
    ed=rep[np.concatenate([T3[:,[0,1]],T3[:,[1,2]],T3[:,[2,0]]])]; cl=connected_components(coo_matrix((np.ones(len(ed)),(ed[:,0],ed[:,1])),shape=(n,n)),directed=False)[1][rep]
    head=np.zeros(n,bool)
    for c in np.unique(cl):
        m=cl==c
        if Q[m,1].min()>.65 and not tail[m].any(): head|=m
    arm=(np.abs(Q[:,0])>.125)&band&~tail&~head; leg=(Q[:,1]<cro+.02)&~tail&~arm; torso=~(head|arm|leg|tail)
    W[head,BI['head']]=1
    chain(torso,['hips','spine','chest','neck','head'],['hips','spine','chest','neck'],w=.05)
    for s,L in [(-1,'L'),(1,'R')]:
        chain(arm&(Q[:,0]*s>0),['arm'+L,'fore'+L,'hand'+L,'handEnd'+L],['arm'+L,'fore'+L,'hand'+L],parent='chest',w=.035)
        chain(leg&(Q[:,0]*s>=0) if s>0 else leg&(Q[:,0]<0),['leg'+L,'shin'+L,'foot'+L,'toe'+L],['leg'+L,'shin'+L,'foot'+L],parent='hips',w=.035)
    # 어깨 위쪽 몸통 점은 팔을 조금 따라가게: 팔을 내리면 어깨선이 둥글게 따라 내려옴 (몸통 나머지는 고정)
    for s_,L in [(-1,'L'),(1,'R')]:
        m=torso&(Q[:,0]*s_>.07)&(Q[:,1]>armY-.03)
        k=np.clip((np.abs(Q[m][:,0])-.07)/.055,0,1)*np.clip((Q[m][:,1]-(armY-.03))/.05,0,1)*np.clip((armY+.08-Q[m][:,1])/.04,0,1)*.7   # 위로는 목 아래까지만
        W[m]=W[m]*(1-k[:,None]); W[np.where(m)[0],BI['arm'+L]]+=k
    if tail.any(): chain(tail,['tail1','tail2','tail3','tailEnd'],['tail1','tail2','tail3'],parent='hips',w=.02)
    W/=W.sum(1,keepdims=True)
    order=np.argsort(-W,1)[:,:4]; SI=order; SW=np.take_along_axis(W,order,1); SW/=SW.sum(1,keepdims=True)
    lab=np.select([head,arm,leg,tail],[0,2,4,6],1)
    sc=SC.get(name,1.)   # 종 사이 크기 맞춤 (리깅은 정규화 크기에서 계산한 뒤 통째로 축소)
    out[name]={'p':(Q0*sc).round(5).ravel().tolist(),'i':T.ravel().tolist(),'si':SI.ravel().tolist(),'sw':SW.round(4).ravel().tolist(),'l':lab.tolist(),'J':{k:[round(x*sc,4) for x in vv] for k,vv in J.items()}}
    print(name,'armY %.3f lx %.3f'%(armY,lx),'counts head %d arm %d leg %d torso %d tail %d'%(head.sum(),arm.sum(),leg.sum(),torso.sum(),tail.sum()),'tail1',out[name]['J']['tail1'])
json.dump(out,open('/tmp/claude-0/s/656511767775/scratchpad/lab/rig.json','w'),separators=(',',':'))
