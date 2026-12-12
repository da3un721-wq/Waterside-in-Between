# 실제 모델 머리 표면에 드로잉을 카메라 방향(θ)으로 비춤 → 정면 텍스처(모델 단위)로 저장.
# 앞쪽(잘 보이는) 반을 좌우 대칭으로 쓰고, 코·입은 드로잉 그대로 얼굴 가운데(x=0)에 맞춤.
import numpy as np, json
from scipy import ndimage as nd
from PIL import Image
P=json.load(open('face/proj.json')); D=json.load(open('lab/rig.json')); K=4; N=1024
PINK=(245/255,173/255,151/255)   # #f5ad97 (피치)
SHIFT_X={'human':.0095}   # 얼굴 앞면 가운데가 x=+.0095라서 이목구비 전체를 그만큼 오른쪽(+x)으로
SC={'dog':.719/.758}
EYE_SCALE={'dog':1.1}   # 눈 크기
BROW_IN={'human':.013}
BROW_DY={'human':.008}   # 눈썹 아래로 (모델 단위)   # 눈썹 간격 좁히기 (한쪽당)
BROWS={'human':(272,218)}   # 드로잉에서 가까운 쪽 눈썹 위치
EYE_IN={'human':.018,'dog':.008}   # 눈 간격 좁히기 (한쪽당, 모델 단위)
DY={'cat':.025,'human':.012,'dog':.012}
MID_DY={}   # 코·입만 따로 아래로
MID_FROM={'dog':'cat'}   # 강아지 코·입 = 고양이 코·입 (모양·위치 그대로)
MIDS={}                       # 이목구비 아래로
EYES={'human':(178,272,259),'cat':(589,690,265),'dog':(1000,1090,267)}
out={}
def zbuf(Q,T,x0,y0,S):
    Z=np.full((N,N),-9.); px=(Q[:,0]-x0)/S*N; py=(y0-Q[:,1])/S*N
    for a,b,c in T:
        xs=px[[a,b,c]]; ys=py[[a,b,c]]; zs=Q[[a,b,c],2]
        i0,i1=int(max(0,np.floor(xs.min()))),int(min(N-1,np.ceil(xs.max()))); j0,j1=int(max(0,np.floor(ys.min()))),int(min(N-1,np.ceil(ys.max())))
        if i1<i0 or j1<j0: continue
        X,Y=np.meshgrid(np.arange(i0,i1+1)+.5,np.arange(j0,j1+1)+.5)
        d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
        if abs(d)<1e-9: continue
        l0=((ys[1]-ys[2])*(X-xs[2])+(xs[2]-xs[1])*(Y-ys[2]))/d; l1=((ys[2]-ys[0])*(X-xs[2])+(xs[0]-xs[2])*(Y-ys[2]))/d; l2=1-l0-l1
        m=(l0>=-1e-6)&(l1>=-1e-6)&(l2>=-1e-6); z=l0*zs[0]+l1*zs[1]+l2*zs[2]
        sub=Z[j0:j1+1,i0:i1+1]; sub[m]=np.maximum(sub[m],z[m])
    return Z
for n,F in P.items():
    E3=dict(F['e3']); sc=SC.get(n,1.); E3={k:v*sc for k,v in E3.items()}; th=np.radians(F['th']); Q=np.array(D[n]['p']).reshape(-1,3); l=np.array(D[n]['l']); T=np.array(D[n]['i']).reshape(-1,3)
    T=T[(l[T]==0).all(1)]
    S=2.7*max(E3['rx'],E3['ry']); x0=-S/2; y0=E3['cy']+S/2   # 텍스처 범위 (모델 단위)
    Z=zbuf(Q,T,x0,y0,S); hit=Z>-9
    g=(np.arange(N)+.5)/N*S; Xg,Yg=np.meshgrid(x0+g,y0-g)
    A=np.array(Image.open(f'face/{n}_feat.png')).astype(float)/255
    hw=np.hypot(E3['rx']*np.cos(th),E3['rz']*np.sin(th)); cu=-E3['cz']*np.sin(th)
    def sample(I,x,y,z,valid):
        u=x*np.cos(th)-z*np.sin(th); X=F['cx']+(u-cu)/hw*F['a']; Y=F['cy']-(y-E3['cy'])/E3['ry']*F['b']
        res=np.stack([nd.map_coordinates(I[...,c],[(Y-F['y0'])*K,(X-F['x0'])*K],order=1,mode='constant') for c in range(4)],-1)
        return res*valid[...,None]
    # 코·입 덩어리
    lab,nl=nd.label(A[...,3]>.15); xl,xr,ye=EYES[n]; cen=np.zeros(nl+1,bool)
    for i,sl in enumerate(nd.find_objects(lab),1):
        ys,xs=np.where(lab[sl]==i); ox=F['x0']+(xs+sl[1].start).mean()/K; oy=F['y0']+(ys+sl[0].start).mean()/K
        if xl+8<ox<xr-8 and oy>ye+4: cen[i]=True
    # 가까운 쪽 눈 덩어리, 수염(가로로 긴 잉크) 덩어리 따로
    ink=(A[...,3]>.15)&(A[...,:3].sum(-1)<.9); li,ni=nd.label(ink)   # 검정 잉크만 (볼터치와 붙어 있어도 분리)
    eye=np.zeros(ni+1,bool); wh=np.zeros(ni+1,bool); brow=np.zeros(ni+1,bool)
    for i,sl in enumerate(nd.find_objects(li),1):
        ys,xs=np.where(li[sl]==i); ox=F['x0']+(xs+sl[1].start).mean()/K; oy=F['y0']+(ys+sl[0].start).mean()/K
        if abs(ox-xr)<12 and abs(oy-ye)<10: eye[i]=True
        if n in BROWS and abs(ox-BROWS[n][0])<12 and abs(oy-BROWS[n][1])<10: brow[i]=True
        Pp=np.stack([xs,ys],1).astype(float); Pp-=Pp.mean(0); ev=np.linalg.eigvalsh(np.cov(Pp.T)+1e-6*np.eye(2))
        if n=='cat' and abs(ox-(xl+xr)/2)>25 and np.sqrt(ev[1]/ev[0])>4 and len(xs)>20*K: wh[i]=True
    cm=cen[lab]; em=eye[li]&~cm; wm=wh[li]&~cm; bm=brow[li]&~cm; C=A*cm[...,None]; Ey=A*em[...,None]; Wh=A*wm[...,None]; Br=A*bm[...,None]; O=A*(~(cm|em|wm|bm))[...,None]
    bl=(O[...,0]-O[...,2])>.25; O[bl,0],O[bl,1],O[bl,2]=PINK   # 볼터치 색
    bc=(C[...,0]-C[...,2])>.25; C[bc,0],C[bc,1],C[bc,2]=PINK   # 사람 코도 같은 색
    # 앞쪽 반(x>0)의 표면점을 양쪽에 씀
    Xa=np.abs(Xg); ia=np.clip(((Xa-x0)/S*N).astype(int),0,N-1); Za=Z[np.arange(N)[:,None],ia]
    side=sample(O,Xa,Yg,Za,hit&(Za>-9))
    # 눈: 가운데 쪽으로 EYE_IN 만큼 (모델 단위) 옮김
    # 볼터치 색 (사용자 지정 #ffdbdb). 코·입 층(사람 분홍 코)은 그대로
    h=N//2
    def inward(L,d):   # 좌우 반쪽을 가운데 쪽으로 d(모델 단위)만큼
        p=int(round(d/S*N)); L[:,h:]=np.roll(L[:,h:],-p,axis=1); L[:,:h]=np.roll(L[:,:h],p,axis=1); return L
    def grow(L,k):     # 덩어리마다 자기 중심 기준으로 k배
        if k==1: return L
        lb,nb=nd.label(L[...,3]>.02); R=np.zeros_like(L)
        for sl in nd.find_objects(lb):
            y0_,y1_,x0_,x1_=sl[0].start-6,sl[0].stop+6,sl[1].start-6,sl[1].stop+6; patch=L[y0_:y1_,x0_:x1_]
            z=nd.zoom(patch,(k,k,1),order=1); cy_,cx_=(y0_+y1_)/2,(x0_+x1_)/2; Y0=int(round(cy_-z.shape[0]/2)); X0=int(round(cx_-z.shape[1]/2))
            R[Y0:Y0+z.shape[0],X0:X0+z.shape[1]]=np.maximum(R[Y0:Y0+z.shape[0],X0:X0+z.shape[1]],z)
        return R
    sideE=inward(grow(sample(Ey,Xa,Yg,Za,hit&(Za>-9)),EYE_SCALE.get(n,1)),EYE_IN.get(n,0))
    sideB=inward(sample(Br,Xa,Yg,Za,hit&(Za>-9)),BROW_IN.get(n,0))
    bd=int(round(BROW_DY.get(n,0)/S*N))
    if bd: sideB=np.roll(sideB,bd,axis=0); sideB[:bd]=0   # 눈썹을 아래로 (눈과의 위아래 간격 줄이기)
    for L_ in (sideB,sideE): side=L_+side*(1-L_[...,3:])
    # 수염(고양이): 그리지 않고 선분으로 뽑아서 입체로 만듦 (오른쪽 반만, 왼쪽은 거울)
    whis=[]
    if n=='cat':
        Wf=sample(Wh,Xg,Yg,Z,hit)[...,3]*(Xg>0); lw,nw=nd.label(Wf>.3)
        for i in range(1,nw+1):
            ys,xs=np.where(lw==i)
            if len(xs)<30: continue
            Pp=np.stack([x0+(xs+.5)/N*S,y0-(ys+.5)/N*S],1); mu=Pp.mean(0); U_,S_,Vt=np.linalg.svd(Pp-mu); dv=Vt[0]; pr=(Pp-mu)@dv
            a_=mu+dv*pr.min(); b_=mu+dv*pr.max()
            if a_[0]>b_[0]: a_,b_=b_,a_
            j=int((y0-a_[1])/S*N); k=int((a_[0]-x0)/S*N); whis.append([float(a_[0]),float(a_[1]-DY.get(n,0)),float(Z[j,k]),float(b_[0]),float(b_[1]-DY.get(n,0))])
    mid0=sample(C,Xg,Yg,Z,hit)
    w=mid0[...,3]; xc=(w*Xg).sum()/max(w.sum(),1e-6)   # 코·입이 실제로 놓인 x → 0으로 옮김
    sh=int(round(xc/S*N)); mid=np.roll(mid0,-sh,axis=1)
    md=int(round(MID_DY.get(n,0)/S*N))
    if md: mid=np.roll(mid,md,axis=0); mid[:md]=0   # 코·입만 아래로
    def mv(L):   # 이목구비 전체 이동 (아래 DY, 옆 SHIFT_X)
        dyp=int(round(DY.get(n,0)/S*N)); sxp=int(round(SHIFT_X.get(n,0)/S*N))
        if dyp: L=np.roll(L,dyp,axis=0); L[:dyp]=0
        if sxp: L=np.roll(L,sxp,axis=1); L[:,:sxp]=0
        return L
    mid=mv(mid); side=mv(side); MIDS[n]=(mid,S)
    if n in MID_FROM:   # 코·입을 다른 캐릭터 것으로 (머리 모양·크기가 같아서 텍스처 칸이 그대로 맞음)
        src,S2=MIDS[MID_FROM[n]]; assert abs(S2-S)<1e-6, (S2,S); mid=src.copy()
    a=mid[...,3]+side[...,3]*(1-mid[...,3])
    rgb=(mid[...,:3]*mid[...,3:]+side[...,:3]*side[...,3:]*(1-mid[...,3:]))/np.maximum(a,1e-4)[...,None]
    img=np.dstack([rgb*255,a*255])
    Image.fromarray(img.clip(0,255).astype(np.uint8),'RGBA').save(f'face/{n}_front.png')
    out[n]=dict(x0=x0,y0=y0,S=S,whis=whis)
    print(n,'코·입 x %.4f → 0'%xc,'th %.1f'%F['th'])
json.dump(out,open('face/front.json','w'))
