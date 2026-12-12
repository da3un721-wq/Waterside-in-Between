# 턱 경사 줄이기 (사람·강아지): 얼굴 아래쪽(턱) 점을 앞으로 채워서 아래로 꺾인 면을 덜 기울게. 옆·뒤통수는 그대로
import numpy as np
JAW={'human':dict(ycut=.88,ych=.775,D=.065,cz=.061,rz=.255),'dog':dict(ycut=.89,ych=.775,D=.07,cz=.065,rz=.266)}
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
    Q[:,2]+=np.maximum(zf-Q[:,2],0)*w*K_; print(n,'moved',(w>.01).sum(),'max',w.max().round(2))
    v['Q']=Q; o[n]=v
np.save('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp.npy',o,allow_pickle=True)
