/* =========================================================
   4. ground · levee · road · paths · water · shore
   ========================================================= */
const BAYS = [];   // rectangles cut into the levee at ground level (climbing wall bay)
const _groundY0 = groundY;
groundY = function (s, u) {   // eslint-disable-line no-func-assign
  for (const b of BAYS) if (s > b.s0 && s < b.s1 && u > leveeU(s) - .5 && u < b.u1) return 0;
  for (const ts of ALL_TUN) { const uL = leveeU(ts); if (Math.abs(s - ts) < TUN.w + .3 && u > uL - .5 && u < uL + 5) return 0;
    if (ts !== START_N) { const d = Math.abs(s - ts); if (d > TUN.w + .9 && d < 17.2 && u > uL - .1 && u < uL + 5.3) return .45 * Math.min(5, Math.floor((u - uL) / 1.05) + 1) - .03; } }   // 계단식 쉼터 자리는 둑을 파냄
  return _groundY0(s, u);
};
const GC = { g1: '#6b9a43', g2: '#82ac4f', g3: '#a3b95a', g4: '#5a883a', dry: '#9fb15c', soil: '#8a7b63', wet: '#6f6450', sand: '#b4a67f', gravel: '#c2b391', emb: '#628f3e', emb2: '#6f9a46', stone: '#b9b3a6', stone2: '#a59f92', top: '#c9c3b8', road: '#5a5d63', city: '#cfc7ba', pave: '#d8cfc2', pave2: '#cdc3b4' };
for (const k in GC) GC[k] = lin(GC[k]);
const lotK = s => LOT(s);
function groundCol(s, u, y) {
  const sh = shoreU(s), uL = leveeU(s);
  if (u < sh - .2) return GC.wet;
  if (YB(s) > .5 && u < WALK[0] - .2) return (Math.floor(s * .5) + Math.floor(u * .5)) % 2 ? GC.pave : GC.pave2;   // 여의도 · 반포 강가 계단 · 광장
  if (u < sh + 1.4) return GC.sand;
  if (inPlaza(s, u)) { if (y < TUN.cityY + .3) return (Math.floor(s * .5) + Math.floor(u * .5)) % 2 ? GC.pave : GC.pave2; return fbm(s * .05, u * .08) > .5 ? GC.g2 : GC.g1; }
  if (u >= uL + RUN + .5) return u < uL + RUN + 3 ? GC.top : u < uL + RUN + ROADW ? GC.road : GC.city;
  if (u > uL - .2) { const t = (u - uL) / RUN; if (wallK(s) > .5 && t > .72) return (Math.floor(y * 1.4) + Math.floor(s * .45)) % 2 ? GC.stone : GC.stone2; return fbm(s * .05, u * .1) > .5 ? GC.emb2 : GC.emb; }
  if (lotK(s) > .3 && u < westU(s) - 5.5 && u > shoreU(s) + 1.4) return GC.gravel.clone().lerp(GC.sand, fbm(s * .08, u * .08) * .6);   // 공터: 흙 · 자갈, 강까지 트임
  const n = fbm(s * .035 + 3, u * .05);
  return n > .72 ? GC.dry : n > .58 ? GC.g3 : n > .42 ? GC.g2 : n > .28 ? GC.g1 : GC.g4;
}
function bankCols(s) {
  const sh = shoreU(s), uL = leveeU(s), c = [sh - 9, sh - 3.2, sh - 1.4, sh, sh + .7, sh + 1.6];
  const n = 40;   // 모든 줄이 같은 열 수 (이웃 줄과 어긋나지 않게)
  for (let i = 1; i < n; i++) c.push(lerp(sh + 1.6, uL, i / n));
  for (let i = 0; i <= 12; i++) c.push(uL + RUN * i / 12);
  c.push(uL + RUN + .6, uL + RUN + 3, uL + RUN + ROADW);
  const bs = uL + RUN + ROADW; c.push(bs + 2, bs + 6, bs + 10, bs + 14); c.cliff = c.length; c.push(bs + 16.99, bs + 17);
  for (let k = 20; k <= 64; k += 4) c.push(bs + k);
  c.push(uL + RUN + 420);
  return c;
}
function buildGround() {
  const A = V3(), Bv = V3(), Cc = V3(), D = V3();
  // 지형 줄: 기본 2m 간격 + 나들목 · 쉼터 · 광장 가장자리에 딱 맞춘 줄 (경계가 비스듬히 묻히지 않게)
  const SS = []; for (let s = -900; s < L + 1500;) { SS.push(s); s += (s < -320 || s > L + 380) ? 8 : 2; }
  for (const ts of ALL_TUN) for (const d of [TUN.w + .3, TUN.w + .9, 17.2]) for (const sg of [-1, 1]) SS.push(ts + sg * d - .02, ts + sg * d + .02);
  for (const x of [FAN.s - FAN.half, FAN.s + FAN.half]) SS.push(x - .02, x + .02);
  SS.sort((a, b) => a - b);
  for (let k = 0; k < SS.length - 1; k++) {
    const s = SS[k], s2 = SS[k + 1], st = s2 - s; if (st < .001) continue;
    const ca = bankCols(s), cb = bankCols(s2), b = bucket('ground', s);
    const n = Math.min(ca.length, cb.length);
    for (let j = 0; j < n - 1; j++) {
      const ua0 = ca[j], ua1 = ca[j + 1], ub0 = cb[j], ub1 = cb[j + 1];
      if (j === ca.cliff && Math.abs(s + st / 2 - START_N) < TUN.w + 1) continue;
      { let cut = false; const sm = s + st / 2; for (const ts of ALL_TUN) { const uL = leveeU(ts); if (Math.abs(sm - ts) < TUN.w + .3 && ua0 >= uL + 3.5 && ub1 <= uL + RUN + .01) cut = true; } if (cut) continue; }   // 나들목 위 둑 경사: 통로 입구를 막지 않게 비움 (위는 덮개로)   // 스폰 광장 쪽 나들목 출구: 흙 벽을 뚫음
      P(s, ua0, groundY(s, ua0), A); P(s, ua1, groundY(s, ua1), Bv); P(s2, ub1, groundY(s2, ub1), Cc); P(s2, ub0, groundY(s2, ub0), D);
      const col = groundCol(s + st / 2, (ua0 + ua1) / 2, (A.y + Cc.y) / 2), k = 1 + (R() - .5) * .08;
      for (const tri of [[A, Bv, Cc], [A, Cc, D]]) for (const v of tri) { b.p.push(v.x, v.y, v.z); b.c.push(col.r * k, col.g * k, col.b * k); }
    }
  }
  // 북쪽 기슭: 물가 · 둔치 · 둑 · 강변북로 · 도시 바닥 (보이기만)
  const nb = [[NORTH + 3, -1.7, '#6f6450'], [NORTH, 0, '#b4a67f'], [NORTH - 2, .05, '#7fa04e'], [NORTH - 40, .1, '#6b9a43'], [NORTH - 44, .3, '#628f3e'], [NORTH - 56, H_LEV, '#628f3e'], [NORTH - 58, H_LEV, '#c9c3b8'], [NORTH - 92, H_LEV, '#5a5d63'], [NORTH - 96, H_LEV, '#cfc7ba'], [NORTH - 900, H_LEV, '#cfc7ba']].map(r => [r[0], r[1], lin(r[2])]);
  for (let j = 0; j < nb.length - 1; j++) add('ground', 0, ribbonGeo(-1500, L + 2200, 10, K(nb[j][0]), K(nb[j + 1][0]), K(nb[j][1]), K(nb[j + 1][1])), null, nb[j][2], { jit: .03, ao: 0 });
}
const texWalk = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c4977c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,240,225' : '90,50,40'},${RR(.05, .16)})`; g.fillRect(RR(0, w), RR(0, h), 2, 2); }
  g.fillStyle = 'rgba(255,248,236,.85)'; g.fillRect(0, 10, w, 7); g.fillRect(0, h - 17, w, 7);
}, true);
const texBike = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#4b4f57'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${RR(.04, .12)})`; g.fillRect(RR(0, w), RR(0, h), 2, 2); }
  g.fillStyle = '#f2f0ea'; g.fillRect(0, 8, w, 6); g.fillRect(0, h - 14, w, 6);
  g.fillStyle = '#e8b938'; g.fillRect(0, h / 2 - 3, w * .55, 6);
}, true);
const matWalk = new THREE.MeshStandardMaterial({ map: texWalk, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const matBikeP = new THREE.MeshStandardMaterial({ map: texBike, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
lampLit(matWalk); lampLit(matBikeP);   // 길에도 가로등 빛이 이어지게
function laneMesh(s0, s1, u0, u1, mat, uvS) { const m = new THREE.Mesh(ribbonGeo(s0, s1, 2, K(u0), K(u1), s => YB(s) + .045, s => YB(s) + .045, uvS), mat); m.receiveShadow = true; scene.add(m); return m; }
/* two lanes side by side along a curve (walk on the river side), narrowing into a tunnel at the end */
function curveLanes(PTS, flip, taper) {
  const f = (WALK[1] - WALK[0]) / (BIKE[1] - WALK[0]), parts = flip ? [[1 - 2 * f, 1, matWalk, 5], [-1, 1 - 2 * (f + .02), matBikeP, 7]] : [[-1, -1 + 2 * f, matWalk, 5], [-1 + 2 * (f + .02), 1, matBikeP, 7]];
  for (const [qa, qb, mat, uvS] of parts) {
    const pos = [], uv = [], idx = [], pa = V3(); let acc = 0;
    for (let i = 0; i < PTS.length; i++) {
      const [s1, u1] = PTS[Math.max(i - 1, 0)], [s2, u2] = PTS[Math.min(i + 1, PTS.length - 1)], [ps, pu] = PTS[i];
      let ts = s2 - s1, tu = u2 - u1; const l = Math.hypot(ts, tu) || 1; ts /= l; tu /= l; const ns = -tu, nu = ts, hw = lerp(4.6, TUN.w - .05, smooth(taper, 1, i / (PTS.length - 1)));
      if (i) acc += Math.hypot(ps - PTS[i - 1][0], pu - PTS[i - 1][1]);
      for (const q of [qa, qb]) { P(ps + ns * hw * q, pu + nu * hw * q, YB(ps) + .05, pa); pos.push(pa.x, pa.y, pa.z); uv.push(acc / uvS, q === qa ? 0 : 1); }
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }
}
function buildPaths() {
  laneMesh(WEST_S - 1, ENDC.p0[0] + 1, WALK[0], WALK[1], matWalk, 5);
  laneMesh(WEST_S - 1, ENDC.p0[0] + 1, BIKE[0], BIKE[1], matBikeP, 7);
  curveLanes(WEST_PTS, true, .82);   // 서쪽: 다리 밑을 지나 방화 나들목으로
  curveLanes(END_PTS, false, 0);     // 동쪽: 반포 옆 나들목으로
  // 연석
  const col = lin('#d6d0c4'), side = lin('#bdb6a9');
  for (const [a, b] of [[WALK[0] - .14, WALK[0]], [WALK[1], BIKE[0]], [BIKE[1], BIKE[1] + .14]]) for (let s0 = WEST_S; s0 < ENDC.p0[0]; s0 += 120) {
    const s1 = Math.min(s0 + 120, ENDC.p0[0]);
    add('flat', s0 + 60, ribbonGeo(s0, s1, 3, K(a), K(b), s => YB(s) + .09, s => YB(s) + .09), null, col, { jit: .02, ao: 0 });
    for (const uu of [a, b]) add('flat', s0 + 60, ribbonGeo(s0, s1, 3, K(uu), K(uu), s => YB(s) - .3, s => YB(s) + .09), null, side, { jit: .02, ao: 0 });
  }
}

/* 물: 틈에 있는 물가의 Reflector 물 (깊이 색 · 윤슬 · 일렁이는 반사 · 밤 빛기둥 · 물가 거품) */
let water, WM;
function buildWater() {
  const C_ = h => new THREE.Color(h);
  const WU = { tDiffuse: { value: null }, color: { value: C_(0xffffff) }, textureMatrix: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uSun: { value: V3(0, 1, 0) }, uSunC: { value: C_('#fff') }, uSh: { value: C_('#7fe2d6') }, uMid: { value: C_('#2fa4cc') }, uDeep: { value: C_('#2b5fc6') }, uHor: { value: C_('#cfe2f1') }, uFog: { value: C_('#cddff0') }, uFD: { value: .0003 }, uSpark: { value: 1 }, uNight: { value: 0 }, uRefl: { value: .5 } };
  const WS = { uniforms: WU, vertexShader: `attribute float aShore;uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;varying float vS;void main(){vS=aShore;vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 color;uniform float uTime,uFD,uSpark,uNight,uRefl;uniform vec3 uSun,uSunC,uSh,uMid,uDeep,uHor,uFog;varying vec4 vUv;varying vec3 vW;varying float vS;
 float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),u.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x),u.y);}
 float hf(vec2 p){float h=ns(p*.045+vec2(uTime*.016,0.));h+=ns(p*.12+vec2(uTime*.05,-uTime*.03))*.5;h+=ns(p*.33+vec2(-uTime*.11,uTime*.07))*.22;h+=ns(p*.9+vec2(uTime*.3,uTime*.18))*.08;return h;}
 void main(){vec2 p=vW.xz;float dc=length(cameraPosition-vW);float k=2.2/(1.+dc*.004);
  float e=.35,h0=hf(p);vec3 N=normalize(vec3(-(hf(p+vec2(e,0.))-h0)/e*k,1.,-(hf(p+vec2(0.,e))-h0)/e*k));
  vec3 V=normalize(cameraPosition-vW);float fr=.06+.94*pow(1.-max(dot(N,V),0.),4.);
  vec4 uv=vUv;uv.x+=N.x*.9*uv.w*.05;uv.y+=N.z*2.2*uv.w*.05;vec3 refl=texture2DProj(tDiffuse,uv).rgb;
  vec3 st=refl;for(int j=1;j<9;j++){float fj=float(j);vec4 u2=uv;u2.y+=fj*.016*u2.w*(.55+.45*sin(p.x*.5+uTime*1.9+fj*1.3));u2.x+=sin(p.y*.9+uTime*2.3+fj)*.004*u2.w;vec3 sm=texture2DProj(tDiffuse,u2).rgb;st=max(st,sm*smoothstep(.25,.8,max(sm.r,max(sm.g,sm.b)))*(1.15-fj/9.));}refl=mix(refl,max(refl,st*1.25),uNight);
  float d=vS;float t1=smoothstep(0.,22.,d),t2=smoothstep(22.,240.,d);vec3 base=mix(uSh,uMid,t1);base=mix(base,uDeep,t2);
  float ca=ns(p*.42+vec2(uTime*.25,uTime*.12));ca=pow(1.-abs(ca*2.-1.),5.);base+=(1.-t1)*vec3(.9,1.,.85)*ca*.08;base=mix(base,uHor,.12*t2);
  vec3 col=mix(base,refl,clamp(fr*1.25,0.,1.)*uRefl);col=mix(col,refl,uRefl*.35);
  vec3 Rv=reflect(-V,N);float sp=max(dot(Rv,uSun),0.);col+=uSunC*pow(sp,260.)*2.2;
  vec2 cell=floor(p*.8+vec2(uTime*.4,0.));float tw=step(.955,hs(cell+floor(uTime*5.)*.13));vec2 fc=fract(p*.8+vec2(uTime*.4,0.))-.5;
  float spk=tw*smoothstep(.3,0.,length(fc))+step(.83,ns(p*1.6+vec2(uTime*.9,-uTime*.6)))*.5;col+=uSunC*spk*pow(sp,7.)*uSpark*1.6;
  float fn=ns(p*.7+vec2(uTime*.4,0.));float fo=smoothstep(1.6,0.,d+(fn-.5)*1.6)*.9+smoothstep(4.,1.,d)*.12;col=mix(col,mix(vec3(.85,.86,.82),uHor*1.4,uNight*.7),fo*(1.-uNight*.75));
  float ff=1.-exp(-uFD*uFD*dc*dc);col=mix(col,uFog,clamp(ff,0.,1.));gl_FragColor=vec4(col,1.);}` };
  const pos = [], sh = [], ix = [];
  const cols = s => { const a = shoreU(s); return [a - 1, a - 3, a - 6, a - 10, a - 18, a - 30, a - 50, a - 90, a - 150, -250, -350, -450, NORTH + 150, NORTH + 90, NORTH + 50, NORTH + 30, NORTH + 18, NORTH + 10, NORTH + 6, NORTH + 3, NORTH + 1]; };
  let n = 0, nc = 0;
  for (let s = -3000; s <= L + 3500; s += (s < -700 || s > L + 700) ? 40 : 8) {
    const cs = cols(s), a = shoreU(s); nc = cs.length;
    for (const u of cs) { const p = P(s, u, 0); pos.push(p.x, -p.z, 0); sh.push(Math.min(a - 1 - u, u - NORTH - 1)); }
    if (n) { const A0 = (n - 1) * nc, B0 = n * nc; for (let j = 0; j < nc - 1; j++) ix.push(A0 + j, B0 + j, A0 + j + 1, B0 + j, B0 + j + 1, A0 + j + 1); }
    n++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aShore', new THREE.Float32BufferAttribute(sh, 1)); g.setIndex(ix); g.computeBoundingSphere();
  const RS = MOBILE ? .28 : .5;
  water = new THREE.Reflector(g, { textureWidth: Math.round(innerWidth * Q.dpr * RS), textureHeight: Math.round(innerHeight * Q.dpr * RS), clipBias: .003, shader: WS });
  water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; water.frustumCulled = false; scene.add(water); WM = water.material.uniforms;
  if (MOBILE) { const ob = water.onBeforeRender; let k = 0; water.onBeforeRender = function (...a) { if ((k++ & 1) === 0) ob.apply(this, a); }; }   // 폰: 물 반사는 두 프레임에 한 번
}
/* 물가 사석 · 밧줄 울타리 · 버드나무 (물길 산책처럼) */
const C = {
  concrete: lin('#cfc8bc'), concrete2: lin('#b6ae9f'), deckTop: lin('#6d6a6a'), steel: lin('#4b5560'), dark: lin('#2c3238'), wood: lin('#a8774f'), wood2: lin('#8c5f3d'),
  rock: ['#9b9282', '#8c8475', '#aba18f', '#7f786c'].map(lin), white: lin('#f3efe6'), green: lin('#3d7a52'), bikeG: lin('#4d9a5b'),
  bin: lin('#5d7c6a'), pole: lin('#3d444c'), mint: lin('#8fd0bf'), coral: lin('#f08a6e'), sky: lin('#8ab9e6'), butter: lin('#f3d27a'), lilac: lin('#b9a3e3'),
  tile: lin('#c45c3e'), tile2: lin('#a94b33'), blue: lin('#3e78b8'), brick: lin('#d98c5f'), cream: lin('#f4ead7'), granite: lin('#c8c1b4'), granite2: lin('#aea698')
};
const circles = [];
function addCircle(s, u, r) { circles.push({ s, u, r }); }
const lampSpots = [];
const CLEAR = [];   // (s0,s1,u0,u1) spots where no plants go (structures)
const CLEARF = [];   // function-shaped clear zones (curved paths)
const clearAt = (s, u, m) => CLEAR.some(r => rectDist(s, u, r) < (m || 0)) || CLEARF.some(f => f(s, u, m || 0));
function buildRiprap() {
  for (let s = -700; s < L + 900; s += .9) {
    if (CLEAR.some(r => r.noRock && s > r.s0 - 1 && s < r.s1 + 1)) continue;
    const sh = shoreU(s), wild = parkK(s) > .5 && s > 60;
    for (let k = 0; k < (wild ? 1 : 2); k++) {
      if (wild && R() < .55) continue;
      const u = RR(sh - 1.6, sh + (wild ? .6 : 1.2)), sc = RR(.35, .8);
      add('flat', s, blob(Math.floor(R() * 7) + 20, 0), M(s + RR(-.4, .4), u, groundY(s, u) + sc * .1, R() * 6, sc * RR(1, 1.6), sc * RR(.45, .7), sc * RR(.9, 1.3)), pick(C.rock), { jit: .1, ao: .3 });
    }
  }
}
function buildRiverFence() {
  const post = lin('#8a6a4c'), rope = lin('#d9c9a8'); let prev = null;
  for (let s = -300; s < ENDC.p0[0]; s += 2.4) {
    if (!fenceOn(s) || CLEAR.some(r => r.noFence && s > r.s0 - 1 && s < r.s1 + 1) || Object.values(BRIDGE_S).some(b => Math.abs(s - b) < 2)) { prev = null; continue; }
    const u = FENCE_U, gy = groundY(s, u);
    add('flat', s, cyl(.06, .05, .72, 6), M(s, u, gy), post, { jit: .06, ao: 0 });
    add('flat', s, new THREE.SphereGeometry(.065, 6, 4).translate(0, .72, 0), M(s, u, gy), post, { jit: .04 });
    const top = P(s, u, gy + .62), mid = P(s, u, gy + .36);
    if (prev) for (const [a, b] of [[prev.top, top], [prev.mid, mid]]) { const c = a.clone().add(b).multiplyScalar(.5); c.y -= .08; add('flat', s, tube(a, c, .016, 4), null, rope, { jit: 0 }); add('flat', s, tube(c, b, .016, 4), null, rope, { jit: 0 }); }
    prev = { top, mid };
  }
}

