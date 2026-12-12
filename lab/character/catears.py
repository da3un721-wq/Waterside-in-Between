# 고양이 귀 길이 줄이기: 두개골(타원체) 바깥으로 나온 귀 부분만 머리 중심 쪽으로 당김 (길이 80%)
import numpy as np
F=.8
o=np.load('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp_symdog.npy',allow_pickle=True).item(); v=dict(o['cat']); Q=v['Q'].copy(); t=v['tail']
c=np.array([0,1.005,.049]); r3=np.array([.245,.214,.248])
d=(Q-c)/r3; r=np.linalg.norm(d,axis=1); m=(~t)&(Q[:,1]>1.1)&(r>1)
Q[m]=c+d[m]/r[m,None]*(1+(r[m]-1)*F)[:,None]*r3
print('moved',m.sum(),'top',v['Q'][:,1].max().round(3),'->',Q[:,1].max().round(3))
v['Q']=Q; o['cat']=v; np.save('/tmp/claude-0/s/656511767775/scratchpad/rig2_tmp.npy',o,allow_pickle=True)
