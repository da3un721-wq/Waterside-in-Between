/* =========================================================
   2. lights, sky (틈에 있는 물가 하늘), time of day = real Seoul time
   ========================================================= */
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(Q.shadow, Q.shadow);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 460 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
scene.add(sun); scene.add(sun.target);
const CC_ = h => new THREE.Color(h), TAU = Math.PI * 2, ss = t => t * t * (3 - 2 * t);
const envUsers = []; function refreshEnv() {}
const skyU={uZen:{value:CC_('#4fa9f0')},uHor:{value:CC_('#c6f1ec')},uGlow:{value:CC_('#fff2c8')},uSun:{value:new THREE.Vector3(0,1,0)},uMoon:{value:new THREE.Vector3(.4,.7,.6).normalize()},uStars:{value:0},uHG:{value:0},uTime:{value:0}};
const SKYM=new THREE.Mesh(new THREE.SphereGeometry(30000,32,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 vD;void main(){vD=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w*.99999;}`,
 fragmentShader:`varying vec3 vD;uniform vec3 uZen,uHor,uGlow,uSun,uMoon;uniform float uStars,uHG,uTime;
 float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 col=mix(uHor,uZen,pow(y,.5));if(d.y<0.)col=uHor*mix(1.,.9,min(-d.y*5.,1.));
  float s=max(dot(d,uSun),0.);col+=uGlow*(pow(s,12.)*.22+pow(s,90.)*.45);col+=uGlow*smoothstep(.99955,.9998,s)*1.1;
  vec3 hd=normalize(vec3(d.x,0.,d.z)),hs=normalize(vec3(uSun.x,0.,uSun.z)+1e-4);col+=uGlow*pow(max(dot(hd,hs),0.),3.)*pow(1.-y,4.)*uHG;
  vec3 q=floor(d*380.);float st=step(.9972,h(q))*uStars*smoothstep(.02,.3,d.y);st*=.55+.45*sin(uTime*2.3+h(q+1.)*60.);col+=vec3(st*.9);
  float m=max(dot(d,uMoon),0.);col+=vec3(.95,.95,1.)*smoothstep(.99965,.9998,m)*uStars+vec3(.35,.4,.6)*pow(m,60.)*uStars*.4;
  gl_FragColor=vec4(col,1.);}`}));SKYM.frustumCulled=false;SKYM.userData.dyn=1;scene.add(SKYM);
const LAT=37.57*Math.PI/180,LON=126.98;
function seoulNow(){const f=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hour12:false}).formatToParts(new Date()),g=t=>+f.find(p=>p.type===t).value;let H=g('hour');if(H===24)H=0;return{y:g('year'),m:g('month'),d:g('day'),h:H+g('minute')/60+g('second')/3600}}
const DOY=(()=>{const t=seoulNow();return Math.round((Date.UTC(t.y,t.m-1,t.d)-Date.UTC(t.y,0,0))/864e5)})();
function sunAt(h,N=DOY){const B=TAU*(N-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),ts=h+(LON-135)/15+eot/60,H=15*(ts-12)*Math.PI/180,dec=23.45*Math.PI/180*Math.sin(TAU*(284+N)/365);
 const sa=Math.sin(LAT)*Math.sin(dec)+Math.cos(LAT)*Math.cos(dec)*Math.cos(H),alt=Math.asin(sa);let az=Math.acos(Math.max(-1,Math.min(1,(Math.sin(dec)-sa*Math.sin(LAT))/(Math.cos(alt)*Math.cos(LAT)))));if(H>0)az=TAU-az;
 return{alt:alt*180/Math.PI,dir:new THREE.Vector3(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt))}}
const SUNSET=(()=>{for(let h=14;h<21;h+=.01)if(sunAt(h).alt<-.83)return h;return 17.5})();
const KQ=(a,o)=>Object.assign({a},o);
const EVE=[KQ(-12,{zen:'#050a1c',hor:'#1c2958',glow:'#6f86d8',sun:'#9cb3ff',si:.35,hs:'#22305e',hg:'#0c0b12',hi:.5,fog:'#141d3c',sh:'#1f5470',mid:'#163c62',deep:'#0c2546',cl:'#2c3868',star:1,spark:0,refl:.92,bt:.85,bs:1.0,hg2:0,ex:1.2,sat:1.05,lr:0,lg:.012,lb:.045,gr:.95,gg:1,gb:1.1}),
 KQ(-5,{zen:'#2c3a7c',hor:'#e3907f',glow:'#ff8a66',sun:'#ff8f70',si:.9,hs:'#7a76b8',hg:'#3b2d5a',hi:.5,fog:'#9a7898',sh:'#4a8ea0',mid:'#2e6690',deep:'#203f70',cl:'#e89a9c',star:.35,spark:.25,refl:.82,bt:.85,bs:.75,hg2:.5,ex:1.12,sat:1.08,lr:.02,lg:.02,lb:.06,gr:1,gg:.98,gb:1.02}),
 KQ(3,{zen:'#5a80b4',hor:'#f4b98a',glow:'#ffc27a',sun:'#ffb26a',si:3.3,hs:'#9db3d4',hg:'#6d5a40',hi:.62,fog:'#e9bd9a',sh:'#9fd0c4',mid:'#4c98ae',deep:'#2c5f8e',cl:'#ffd9c2',star:0,spark:1,refl:.66,bt:.9,bs:.55,hg2:.6,ex:1.05,sat:1.12,lr:.03,lg:.028,lb:.06,gr:1.05,gg:1,gb:.92}),
 KQ(20,{zen:'#4b88cf',hor:'#cfe2f1',glow:'#fff3dc',sun:'#fff0d8',si:2.1,hs:'#b9d4f2',hg:'#7a6a50',hi:.55,fog:'#cddff0',sh:'#7fe2d6',mid:'#2fa4cc',deep:'#2b5fc6',cl:'#ffffff',star:0,spark:.9,refl:.5,bt:.9,bs:.22,hg2:.1,ex:.9,sat:1.08,lr:0,lg:.01,lb:.025,gr:1.02,gg:1,gb:.98})];
const MOR=EVE.map(k=>Object.assign({},k));Object.assign(MOR[1],{hor:'#c9a3d8',zen:'#55609e',glow:'#f6b3c6',fog:'#b79fc8',cl:'#e8bfd2',sun:'#f4a6c0'});Object.assign(MOR[2],{hor:'#ffd0b4',zen:'#9fb1e6',glow:'#ffc7a0',fog:'#f4cfc0',cl:'#ffe3d8',sun:'#ffc39a'});
function palette(alt,eve){const T=eve?EVE:MOR;let i=0;while(i<T.length-2&&alt>T[i+1].a)i++;const A=T[i],B=T[i+1],t=ss(Math.max(0,Math.min(1,(alt-A.a)/(B.a-A.a))));const o={};
 for(const k in A){if(k==='a')continue;o[k]=typeof A[k]==='number'?A[k]+(B[k]-A[k])*t:CC_(A[k]).lerp(CC_(B[k]),t)}return o}

