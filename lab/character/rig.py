import json,numpy as np
M=json.load(open('/tmp/claude-0/s/656511767775/scratchpad/lab/models.json'))
for k in M: M[k].pop('J',None); M[k].pop('lab',None)
def fit(k):
    P=np.array(M[k]['p']).reshape(-1,3); H=P[:,1].max()
    body=P[P[:,2]>-.12]; cc=body[np.abs(body[:,0])<.02]; crotch=float(np.sort(cc[:,1])[1])
    # 머리: 목 위로 가장 좁아지는 높이 = 턱
    ys=np.arange(.70,.95,.01); wid=[np.abs(P[np.abs(P[:,1]-y)<.012][:,0]).max() if (np.abs(P[:,1]-y)<.012).any() else 9 for y in ys]
    chin=.80   # 세 모델 모두 머리 아래 끝(턱)이 약 0.80m
    J={}
    zc=lambda m: float(np.median(P[m][:,2])) if m.any() else 0.
    J['hips']=[0,crotch+.06,zc((P[:,1]>crotch)&(P[:,1]<crotch+.12)&(np.abs(P[:,0])<.1)&(P[:,2]>-.12))]
    sh_y=chin-.06
    J['chest']=[0,sh_y-.06,zc((np.abs(P[:,1]-(sh_y-.06))<.03)&(np.abs(P[:,0])<.1))]
    J['spine']=[0,(J['hips'][1]+J['chest'][1])/2,(J['hips'][2]+J['chest'][2])/2]
    J['neck']=[0,chin-.015,zc((np.abs(P[:,1]-chin)<.03)&(np.abs(P[:,0])<.06))]
    J['head']=[0,chin+.01,J['neck'][2]]; J['headEnd']=[0,H,J['neck'][2]]
    lab=np.full(len(P),'torso',dtype=object)
    lab[P[:,1]>chin-.005]='head'
    tail=(P[:,2]<-.115)&(P[:,1]<crotch+.25)&(k!='human'); lab[tail]='tail'
    for s,L in [(-1,'L'),(1,'R')]:
        arm=(s*P[:,0]>.155)&(P[:,1]>crotch-.06)&(P[:,1]<chin-.04)&(lab!='tail'); lab[arm]='arm'+L
        leg=(s*P[:,0]>0)&(P[:,1]<crotch+.02)&(lab=='torso'); lab[leg]='leg'+L
        A=P[arm]; bot=A[np.argmin(A[:,1])]; sh=np.array([s*.125,sh_y-.01,zc((np.abs(P[:,1]-sh_y)<.04)&(s*P[:,0]>.08)&(s*P[:,0]<.17))])
        J['arm'+L]=sh.tolist(); J['fore'+L]=(sh+(bot-sh)*.42).tolist(); J['hand'+L]=(sh+(bot-sh)*.74).tolist(); J['handEnd'+L]=bot.tolist()
        G=P[(lab=='leg'+L)&(P[:,1]<crotch-.05)]; lx=float(np.median(G[:,0])); lz=float(np.median(G[:,2]))
        F=P[(lab=='leg'+L)&(P[:,1]<.05)]; toe=F[np.argmax(F[:,2])]
        J['leg'+L]=[lx,crotch+.03,lz]; J['shin'+L]=[lx,crotch*.55,lz]; J['foot'+L]=[lx,.07,lz]; J['toe'+L]=[lx,.02,float(toe[2])]
    if tail.any():
        T=P[tail]; root=T[np.argmax(T[:,2])]; d=np.linalg.norm(T-root,axis=1); end=T[np.argmax(d)]
        pts=[]; 
        for f in (0,.33,.66):
            m=np.abs(d-f*d.max())<d.max()*.12; pts.append(T[m].mean(0))
        root2=np.array([0,J['hips'][1]-.02,J['hips'][2]-.06])
        J['tail1']=root2.tolist(); J['tail2']=pts[1].tolist(); J['tail3']=pts[2].tolist(); J['tailEnd']=end.tolist()
    else:
        J['tail1']=[0,crotch+.05,-.08]; J['tail2']=[0,crotch,-.1]; J['tail3']=[0,crotch-.05,-.12]; J['tailEnd']=[0,crotch-.1,-.14]
    M[k]['J']={a:[round(x,4) for x in b] for a,b in J.items()}; M[k]['lab']=lab.tolist()
    from collections import Counter; print(k,'crotch %.3f chin %.3f'%(crotch,chin), Counter(lab.tolist()))
    for a in ['armL','handL','handEndL','legL','footL','toeL','tail1','tail2','tailEnd']: print('   ',a,M[k]['J'][a])
for k in ['human','cat','dog']: fit(k)
json.dump(M,open('/tmp/claude-0/s/656511767775/scratchpad/lab/models.json','w'))
