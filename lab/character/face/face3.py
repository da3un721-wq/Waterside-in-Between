# 드로잉에서 얼굴 이목구비만 RGBA로 떼어냄 (검정 잉크 + 볼터치/코 산호색), 4배 확대. 투영 변수도 저장
import numpy as np, cv2, json, base64
from scipy import ndimage as nd
from PIL import Image
src=Image.open('/tmp/claude-0/-home-user/436eb419-155b-523c-8178-7cedd5cbc722/images/7.webp').convert('RGB')
# 드로잉에서 읽은 두개골 윤곽(귀 제외): 가운데 cx,cy, 가로/세로 반지름 a,b (px). 시점 각도 th(도): 눈 두 개가 대칭이 되는 각도
E={'human':dict(cx=256,cy=228.5,a=96,b=102.5),'cat':dict(cx=669,cy=251,a=101,b=92),'dog':dict(cx=1080,cy=245,a=100,b=97)}
EYES={'human':(178,272,259),'cat':(589,690,265),'dog':(1000,1090,267)}
# 3D 두개골 타원체 (모델에서 잼)
# 주의: 강아지 e3 는 doghead.py 가 고양이 머리 기준으로 proj.json 에 덮어씀 → face3 다시 돌리면 doghead.py 도 다시 돌릴 것
E3={'human':dict(cy=1.044,ry=.256,cz=.061,rz=.255,rx=.255),'cat':dict(cy=1.005,ry=.214,cz=.049,rz=.248,rx=.245),'dog':dict(cy=1.039,ry=.261,cz=.065,rz=.266,rx=.266)}
K=4; out={}
for n,e in E.items():
    # 시점 각도: 두 눈 경도가 ±φ 가 되게 → sin(-φ-θ)·c = uL, sin(φ-θ)·c = uR  (화면 u = 오른쪽 +, 카메라가 +x 쪽(캐릭터 왼쪽)으로 θ 돌아감 → 앞중심은 u=-sinθ)
    xl,xr,ye=EYES[n]; c=np.sqrt(1-((ye-e['cy'])/e['b'])**2); uL=(xl-e['cx'])/e['a']/c; uR=(xr-e['cx'])/e['a']/c
    A=np.arcsin(np.clip(uL,-1,1)); Bq=np.arcsin(np.clip(uR,-1,1)); th=-(A+Bq)/2; ph=(Bq-A)/2
    x0,y0=e['cx']-1.3*e['a'],e['cy']-1.3*e['b']; w,h=2.6*e['a'],2.6*e['b']
    crop=src.crop((int(x0),int(y0),int(x0+w),int(y0+h))).resize((int(w)*K,int(h)*K),Image.BICUBIC)
    I=np.array(crop).astype(float); s=I.sum(2); L=s/3; r,g,b=I[...,0],I[...,1],I[...,2]
    core=s<110
    # 윤곽선 조각 버리기: 두개골 안쪽에 있는 덩어리 + 가로로 긴 수염만 남김
    lab,nl=nd.label(core); keep=np.zeros(nl+1,bool)
    for i,sl in enumerate(nd.find_objects(lab),1):
        ys,xs=np.where(lab[sl]==i); ys=ys+sl[0].start; xs=xs+sl[1].start
        ox=x0+xs.mean()/K; oy=y0+ys.mean()/K; rr=np.hypot((ox-e['cx'])/e['a'],(oy-e['cy'])/e['b'])
        P=np.stack([xs,ys],1).astype(float); P-=P.mean(0); ev,evec=np.linalg.eigh(np.cov(P.T)+1e-6*np.eye(2)); el=np.sqrt(ev[1]/max(ev[0],1e-6)); ang=np.degrees(np.arctan2(abs(evec[1,1]),abs(evec[0,1])))
        if len(xs)<8*K*K: continue   # 아주 작은 점(귀 윤곽 끊긴 조각)
        keep[i]=((rr<.93) and not (el>6 and ang>50)) or (el>4 and ang<35 and rr<1.25 and len(xs)>8*K*K)
    core=keep[lab]
    zone=nd.binary_dilation(core,iterations=2*K)
    ai=np.clip((212-L)/(212-10),0,1)*zone; ai=np.clip((ai-.4)/.55,0,1)   # 메시 선(중간 밝기)은 빼고 검정만
    cor=np.clip(((r-b)-60)/(105-60),0,1)*(r>170); cor=nd.binary_opening(cor>.05,iterations=K)*cor
    corc=np.median(I[(r-b)>100],axis=0) if ((r-b)>100).any() else np.array([247,135,118])
    # 합성: 볼터치 위에 잉크
    a=ai+cor*(1-ai); rgb=(np.zeros(3)[None,None,:]*ai[...,None]+corc[None,None,:]*(cor*(1-ai))[...,None])/np.maximum(a,1e-4)[...,None]
    rgba=np.dstack([rgb,a*255]).clip(0,255).astype(np.uint8)
    Image.fromarray(rgba,'RGBA').save(f'face/{n}_feat.png')
    out[n]=dict(th=float(np.degrees(th)),ph=float(np.degrees(ph)),x0=float(int(x0)),y0=float(int(y0)),w=float(int(w)),h=float(int(h)),**e,e3=E3[n])
    print(n,'θ %.1f° 눈 경도 ±%.1f°'%(np.degrees(th),np.degrees(ph)),'tex',rgba.shape,'coral',corc.round())
json.dump(out,open('face/proj.json','w'),indent=1)
