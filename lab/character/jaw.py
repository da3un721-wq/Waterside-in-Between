# 턱 경사 줄이기 (사람·강아지): 얼굴 아래쪽(턱) 점을 앞으로 채워서 아래로 꺾인 면을 덜 기울게. 옆·뒤통수는 그대로
import numpy as np
JAW={'human':dict(K=.55,ycut=.88,ych=.775,D=.065,cz=.061,rz=.255)}   # 강아지는 머리를 고양이 머리로 바꿔서 제외 (doghead.py)
K_=.8   # 앞면까지 얼마나 채울지
o=np.load('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp_catears.npy',allow_pickle=True).item()
ss=lambda e0,e1,x: (lambda t: t*t*(3-2*t))(np.clip((x-e0)/(e1-e0),0,1))
for n,p in JAW.items():
    v=dict(o[n]); Q=v['Q'].copy(); t=v['tail']
    w=ss(p['ycut'],p['ych'],Q[:,1])*(Q[:,1]>p['ych']-.06)   # 턱 끝으로 갈수록 1
    f=np.clip((Q[:,2]-p['cz'])/(p['rz']*.6),0,1)            # 앞쪽일수록 1
    w=w*f*(~t); w[Q[:,1]<p['ych']]*=np.clip((Q[Q[:,1]<p['ych'],1]-(p['ych']-.06))/.06,0,1)   # 목 쪽으로는 빠르게 0
    # 같은 가로 위치(x)의 얼굴 앞면 z 까지만 채움 (넘어가서 뾰족해지지 않게)
    ref=(~t)&(Q[:,1]>p['ycut']-.04)&(Q[:,1]<p['ycut']+.06)
    zf=np.array([Q[ref&(np.abs(Q[:,0]-Q[i,0])<.035),2].max() if (ref&(np.abs(Q[:,0]-Q[i,0])<.035)).any() else Q[i,2] for i in range(len(Q))])
    Q[:,2]+=np.maximum(zf-Q[:,2],0)*w*p.get('K',K_);
    if p.get('smooth'):   # 하관 다듬기: 턱 부분만 이웃 점 평균으로 매끄럽게 (Taubin: 줄어들지 않게 +/− 번갈아)
        T=v['T'].reshape(-1,3); nb=[set() for _ in range(len(Q))]
        for a_,b_,c_ in T: nb[a_]|={b_,c_}; nb[b_]|={a_,c_}; nb[c_]|={a_,b_}
        rg=(~t)&(Q[:,1]>p['ych']-.005)&(Q[:,1]<.94)&(Q[:,2]>p['cz']); sw_=np.clip((Q[:,2]-p['cz'])/(p['rz']*.5),0,1)*rg
        idx=np.where(rg)[0]
        for it in range(p['smooth']):
            for lam in (.5,-.53):
                L=np.array([Q[list(nb[i])].mean(0)-Q[i] for i in idx]); Q[idx]+=lam*sw_[idx,None]*L
    print(n,'moved',(w>.01).sum(),'max',w.max().round(2))
    if p.get('flat'):   # 얼굴 앞면/턱 경계 없애기: 경계 점 줄(0.855~0.895)만 이웃 점 평균 쪽으로 옮겨서 위아래 면이 한 면처럼 이어지게
        r=np.where((~t)&(Q[:,1]>.855)&(Q[:,1]<.895)&(Q[:,2]>.15))[0]; T_=v['T'].reshape(-1,3); nb={i:set() for i in r}
        for a_,b_,c_ in T_:
            for x_,y_,z_ in ((a_,b_,c_),(b_,a_,c_),(c_,a_,b_)):
                if x_ in nb: nb[x_]|={y_,z_}
        for it in range(p['flat']):
            Q[r]=np.array([Q[list(nb[i])].mean(0) for i in r])*.5+Q[r]*.5
        print(n,'경계 줄 평평하게',len(r))
    v['Q']=Q; o[n]=v
np.save('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp_jaw.npy',o,allow_pickle=True)
