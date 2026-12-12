/* =========================================================
   새 캐릭터 (lab/character 에서 만든 것: Tripo 모델 + 리깅 + 드로잉 얼굴). 사람 · 고양이 · 강아지
   데이터: public/assets/chars.json (점 · 면 · 뼈 가중치 · 뼈 위치 · 얼굴 그림) → NC.data (boot 에서 채움)
   animAv 는 예전 뼈 이름을 그대로 씀. 다른 점: 모델이 T자라서 팔은 z 로 NC.ARM 만큼 내린 게 기본, 팔꿈치는 fore.rotation.y
   ========================================================= */
const NC = { data: null, scale: 1.2, ARM: 1.2, eyeUp: .26 };   // scale: 모델 키 1.30 → 게임 1.56 (예전 캐릭터와 비슷하게)
const NC_BONES = [['hips', null], ['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck'],
  ...['L', 'R'].flatMap(L => [['arm' + L, 'chest'], ['fore' + L, 'arm' + L], ['hand' + L, 'fore' + L], ['leg' + L, 'hips'], ['shin' + L, 'leg' + L], ['foot' + L, 'shin' + L]]),
  ['tail1', 'hips'], ['tail2', 'tail1'], ['tail3', 'tail2']];
const NC_BI = Object.fromEntries(NC_BONES.map((b, i) => [b[0], i]));
const ncSkinMat = new THREE.MeshStandardMaterial({ color: lin('#e7dfd3'), roughness: .92, metalness: 0, skinning: true, side: THREE.DoubleSide });   // 접히는 안쪽 면도 살색 (검은 틈 안 보이게)
const NC_OUT = { value: .01 };   // 외곽선 두께
const ncOutMat = new THREE.MeshBasicMaterial({ color: lin('#4a4038'), side: THREE.BackSide, skinning: true, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3, depthFunc: THREE.LessDepth });
ncOutMat.onBeforeCompile = sh => { sh.uniforms.uOut = NC_OUT; sh.vertexShader = 'uniform float uOut;\nattribute float oscale;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uOut * oscale;'); };
ncOutMat.customProgramCacheKey = () => 'nc-out';
const NC_SMOOTH = { human: { y1: .97, z0: .1 } };   // 사람: 얼굴 아래쪽(눈 밑~턱)만 부드러운 음영 (턱 경계선 없앰)
const NC_G = {};
function ncGeo(sp) {   // 종별로 한 번만: 몸(각진 음영) · 외곽선용 · 얼굴 판 · 인라인 치수
  if (NC_G[sp]) return NC_G[sp]; const d = NC.data[sp], J = d.J;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setIndex(d.i); g.computeVertexNormals();
  const p = g.attributes.position, n = p.count;
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sw, 4));
  const cr = J.legL[1], OS = new Float32Array(n); for (let i = 0; i < n; i++) { const y = p.getY(i), l = d.l[i]; OS[i] = (l === 1 && y < cr + .1) || (l === 4 && y > cr - .09) ? 0 : 1; }   // 사타구니 · 엉덩이 접히는 곳은 외곽선 빼기
  g.setAttribute('oscale', new THREE.BufferAttribute(OS, 1)); g.computeBoundingSphere();
  const gf = g.toNonIndexed(); gf.computeVertexNormals();   // 면마다 법선 따로 = 각진 로우폴리 음영
  const SM = NC_SMOOTH[sp], ix = g.index.array;
  if (SM) { const fn = gf.attributes.normal, sn = g.attributes.normal;
    for (let k = 0; k < ix.length; k += 3) { const t3 = [ix[k], ix[k + 1], ix[k + 2]]; if (t3.some(i => d.l[i] !== 0)) continue;
      const cy = (p.getY(t3[0]) + p.getY(t3[1]) + p.getY(t3[2])) / 3, cz = (p.getZ(t3[0]) + p.getZ(t3[1]) + p.getZ(t3[2])) / 3; if (cy > SM.y1 || cz < SM.z0) continue;
      t3.forEach((i, j) => fn.setXYZ(k + j, sn.getX(i), sn.getY(i), sn.getZ(i))); } }
  gf.computeBoundingSphere();
  /* 얼굴: 머리 앞면 삼각형을 복사해 살짝 띄운 판 + 드로잉에서 떼어낸 이목구비 그림 (정면 평면 투영, 모델 단위) */
  const F = d.face, Nn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, NR = [], pos = [], uv = [], SI = [], SW = [], v = new THREE.Vector3(), nv = new THREE.Vector3();
  for (let k = 0; k < ix.length; k += 3) { const t3 = [ix[k], ix[k + 1], ix[k + 2]]; if (t3.some(i => d.l[i] !== 0)) continue;
    if ((Nn.getZ(t3[0]) + Nn.getZ(t3[1]) + Nn.getZ(t3[2])) / 3 < .1) continue;
    t3.forEach((i, j) => { v.fromBufferAttribute(p, i); uv.push((v.x - F.x0) / F.S, 1 - (F.y0 - v.y) / F.S); nv.fromBufferAttribute(Nn, i); v.addScaledVector(nv, .0025); pos.push(v.x, v.y, v.z);
      NR.push(gf.attributes.normal.getX(k + j), gf.attributes.normal.getY(k + j), gf.attributes.normal.getZ(k + j)); SI.push(si.getX(i), si.getY(i), si.getZ(i), si.getW(i)); SW.push(sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)); }); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3));
  fg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); fg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); fg.computeBoundingSphere();
  const tex = new THREE.TextureLoader().load(F.img); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const fm = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, map: tex, transparent: true, skinning: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  /* 인라인 치수: 발 · 정강이 고리 크기 (양발 다) */
  const box = (y0, y1) => { const b = { x0: 9, x1: -9, z0: 9, z1: -9, y1: 0 };
    for (let i = 0; i < d.l.length; i++) { const x = Math.abs(d.p[i * 3]), y = d.p[i * 3 + 1], z = d.p[i * 3 + 2]; if (d.l[i] !== 4 || y < y0 || y > y1) continue;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.y1 = Math.max(b.y1, y); } return b; };
  return NC_G[sp] = { g, gf, J, face: { g: fg, m: fm }, fb: box(-1, .1), ab: box(.15, .25) };
}
function ncWhiskers(sp, G, B) {   // 고양이 수염: 드로잉에서 뽑은 선분 위치 · 방향 그대로, 볼에서 시작해 얼굴 밖으로 (머리 뼈에 붙음)
  const W = NC.data[sp].face.whis; if (!W || !W.length) return;
  if (!G.whis) { const tmp = new THREE.Mesh(G.g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(), hj = new THREE.Vector3(...G.J.head); G.whis = [];
    for (const s of [1, -1]) for (const [x1, y1, , x2, y2] of W) {
      rc.set(new THREE.Vector3(s * x1, y1, 2), new THREE.Vector3(0, 0, -1)); const hit = rc.intersectObject(tmp)[0]; if (!hit) continue;
      const dx = (x2 - x1) * s, dy = y2 - y1, L = Math.hypot(dx, dy) * 2.1, dir = new THREE.Vector3(dx, dy, -.35 * Math.abs(dx)).normalize();
      const geo = new THREE.CylinderGeometry(.0026, .0034, L, 5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), c = hit.point.clone().add(new THREE.Vector3(0, 0, .003)).addScaledVector(dir, L / 2).sub(hj);
      geo.applyMatrix4(new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1))); G.whis.push(geo); }
    G.whisGeo = THREE.BufferGeometryUtils.mergeBufferGeometries(G.whis); G.whisMat = new THREE.MeshBasicMaterial({ color: 0x111111 }); }
  B.head.add(new THREE.Mesh(G.whisGeo, G.whisMat));
}
/* 뼈대 + 몸 · 외곽선 · 얼굴. body = 키 배율을 가진 그룹 (animAv 가 position.y 로 인라인 높이를 올림) */
function ncBuildRig(sp, root) {
  const G = ncGeo(sp), J = G.J, body = new THREE.Group(); body.scale.setScalar(NC.scale); root.add(body);
  const bones = NC_BONES.map(([name, par]) => { const b = new THREE.Bone(); b.name = name; const p = J[name], q = par ? J[par] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.rest = b.position.clone(); return b; });
  NC_BONES.forEach(([name, par], i) => { if (par) bones[NC_BI[par]].add(bones[i]); });
  body.add(bones[0]); root.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones);
  const skin = new THREE.SkinnedMesh(G.gf, ncSkinMat), outline = new THREE.SkinnedMesh(G.g, ncOutMat), face = new THREE.SkinnedMesh(G.face.g, G.face.m);
  skin.castShadow = true; outline.renderOrder = 1; face.renderOrder = 2;
  for (const x of [skin, outline, face]) { x.frustumCulled = false; body.add(x); x.bind(skel); }
  const B = Object.fromEntries(bones.map(b => [b.name, b]));
  B.armL.rotation.z = NC.ARM; B.armR.rotation.z = -NC.ARM;   // T자 모델: 팔 내린 게 기본
  ncWhiskers(sp, G, B);
  return { body, outline, skin, B, species: sp };
}
/* 인라인: 발(발 뼈, 앞코 튀어나온 신발) + 발목 커프(정강이 뼈) 두 조각. 신발 색은 boot 재질 (대여소에서 고른 색) */
function ncSkates(sp, B, col) {
  const G = ncGeo(sp), J = G.J, fb = G.fb, ab = G.ab;
  const WR = .032, MG = .02, AM = .014, TOE = .05, NOSE = .05, SOLE = .02, CUFF = .19;
  const FW = fb.x1 - fb.x0 + MG * 2, zb = fb.z0 - MG, zf = fb.z1 + MG, zn = zf + TOE, FL = zn - zb, top = fb.y1 + MG;
  if (!G.shoe) { const h = top + MG, g = new THREE.BoxGeometry(FW, h, FL, 2, 1, 10), p = g.attributes.position;   // 앞쪽 윗면을 낮추고 코끝을 좁힘
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + (zb + zn) / 2, k = THREE.MathUtils.smoothstep(z, zf - .07, zn);
      if (p.getY(i) > 0) p.setY(i, h / 2 - (h - NOSE) * k); p.setX(i, p.getX(i) * (1 - .3 * k * k)); }
    g.computeVertexNormals(); G.shoe = g; }
  const boot = new THREE.MeshStandardMaterial({ color: lin(col || '#1c1d20'), flatShading: true, roughness: .55 });
  const gr = ncSkates.gr || (ncSkates.gr = new THREE.MeshStandardMaterial({ color: lin('#3a3c40'), flatShading: true, roughness: .45, metalness: .3 })), wh = ncSkates.wh || (ncSkates.wh = new THREE.MeshStandardMaterial({ color: lin('#55585d'), flatShading: true, roughness: .6 }));
  const out = ['L', 'R'].map(L => { const g = new THREE.Group(), sg = L === 'L' ? -1 : 1, fj = J['foot' + L], sj = J['shin' + L];
    const bx = (w, h, d, m, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
    const cx = sg * (fb.x0 + fb.x1) / 2 - fj[0], y0 = -fj[1], cz = (zb + zn) / 2 - fj[2];
    const shoe = new THREE.Mesh(G.shoe, boot); shoe.position.set(cx, y0 + (top - MG) / 2, cz); shoe.castShadow = true; g.add(shoe);
    bx(FW * .9, SOLE, FL * .94, boot, cx, y0 - MG - SOLE / 2, cz, g); bx(FW * .5, .012, .05, gr, cx, y0 + top - .002, zf - .1 - fj[2], g); bx(.032, .016, FL * .86, gr, cx, y0 - MG - SOLE - .008, cz, g);
    const yW = y0 - MG - SOLE - .016 - WR + .004; for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, .044, 12).rotateZ(Math.PI / 2), wh); w.position.set(cx, yW, cz - FL * .35 + FL * .7 * k / 3); g.add(w); }
    const c = new THREE.Group(), AW = ab.x1 - ab.x0 + AM * 2, AL = ab.z1 - ab.z0 + AM * 2, acx = sg * (ab.x0 + ab.x1) / 2 - sj[0], acz = (ab.z0 + ab.z1) / 2 - sj[2], cy0 = fb.y1 * .55 - sj[1], cy1 = CUFF - sj[1];
    bx(AW, cy1 - cy0, AL, boot, acx, (cy0 + cy1) / 2, acz, c); bx(AW + .006, .016, AL + .006, gr, acx, cy1 - .03, acz, c);
    g.visible = c.visible = false; B['foot' + L].add(g); B['shin' + L].add(c); return { g, c }; });
  out.boot = boot; out.lift = (MG + SOLE + .016 + WR * 2 - .004 - .012) * NC.scale; return out;
}
/* 자전거 · 인라인 자세 (연구실과 같은 값). 목표값으로 부드럽게 따라감 */
function ncRide(av, m, c, a, k, t) {
  const B = av.rig.B, E = (o, x, y, z) => { o.rotation.x = dmp(o.rotation.x, x, k); o.rotation.y = dmp(o.rotation.y, y, k); o.rotation.z = dmp(o.rotation.z, z, k); };
  const hr = B.hips.userData.rest; let lift = 0, hy = hr.y, hx = hr.x, hry = 0;
  B.neck.rotation.set(0, 0, 0);
  if (m === 'bike') {
    E(B.spine, .14, 0, 0); E(B.chest, .04, 0, 0); E(B.head, -.12, 0, 0); E(B.tail1, .9, 0, 0); E(B.tail2, .35, 0, 0); E(B.tail3, .25, 0, 0);
    for (const [L, ph, s] of [['L', 0, -1], ['R', Math.PI, 1]]) { const q = Math.sin(c + ph);
      E(B['leg' + L], -1.32 + q * .34, 0, 0); E(B['shin' + L], 1.45 - q * .42, 0, 0); E(B['foot' + L], -.1 - q * .12, 0, 0); E(B['arm' + L], -.95, 0, -s * 1.36); E(B['fore' + L], 0, -s * .35, 0); }
  } else {
    lift = av.skates.lift; hy -= .035; hry = Math.sin(c) * .12 * a; hx += Math.sin(c) * .025 * a;
    E(B.spine, .17, 0, 0); E(B.chest, .05, 0, 0); E(B.head, -.14, 0, 0); E(B.tail1, 0, 0, Math.sin(t * 2.2) * .12); E(B.tail2, 0, 0, Math.sin(t * 2.2 - .6) * .18); E(B.tail3, 0, 0, Math.sin(t * 2.2 - 1.2) * .22);
    for (const [L, ph, s] of [['L', 0, -1], ['R', Math.PI, 1]]) { const q = Math.max(0, Math.sin(c + ph)) * a, lx = -.42 + .5 * q, sx = .72 - .5 * q;
      E(B['leg' + L], lx, 0, s * .34 * q); E(B['shin' + L], sx, 0, 0); E(B['foot' + L], -(lx + sx) + .3 - .1 * q, 0, 0); E(B['arm' + L], -Math.sin(c + ph) * .55 * a - .1, 0, -s * 1.02); E(B['fore' + L], 0, -s * .4, 0); }
  }
  B.hips.position.x = dmp(B.hips.position.x, hx, k); B.hips.position.y = dmp(B.hips.position.y, hy, k); B.hips.position.z = hr.z;
  B.hips.rotation.x = dmp(B.hips.rotation.x, 0, k); B.hips.rotation.y = dmp(B.hips.rotation.y, hry, k);
  av.rig.body.position.y = dmp(av.rig.body.position.y, lift, k);
}
/* 자전거: 캐릭터 몸에 맞춰 안장 · 핸들 · 페달 위치를 잡음 (종별로 한 번 재고, 몸체 모양은 색별로 한 번 만듦) */
const NC_BIKE = {};
function ncBikeFit(sp) {
  if (NC_BIKE[sp]) return NC_BIKE[sp];
  const root = new THREE.Group(), rig = ncBuildRig(sp, root), av = { rig, skates: { lift: 0 } }, B = rig.B;
  const wp = (name, c) => { ncRide(av, 'bike', c, 1, 1, 0); root.updateMatrixWorld(true); return B[name].getWorldPosition(new THREE.Vector3()); };
  const hip = wp('hips', 0), hands = wp('handL', 0).add(wp('handR', 0)).multiplyScalar(.5), handW = Math.abs(wp('handL', 0).x - wp('handR', 0).x) / 2;
  const crank = [0, 1, 2, 3].map(q => wp('footL', q * Math.PI / 2)).reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(.25); crank.x = 0;
  ncRide(av, 'bike', 0, 1, 1, 0); root.updateMatrixWorld(true);
  const m = rig.outline, pa = m.geometry.attributes.position, q = new THREE.Vector3(); let lo = 9, zs = 0, n = 0;   // 앉은 자세에서 엉덩이 맨 아래 높이를 실제로 잼
  for (let i = 0; i < pa.count; i++) { q.fromBufferAttribute(pa, i); m.boneTransform(i, q); q.applyMatrix4(m.matrixWorld); if (Math.abs(q.x) < .11 && q.z < hip.z + .05 && q.z > hip.z - .17 && q.y < hip.y + .02) { if (q.y < lo) lo = q.y; zs += q.z; n++; } }
  const rw = .16 * NC.scale, seat = V3(0, lo - .03, n ? zs / n : hip.z), front = V3(0, hands.y - .1, hands.z + .05);
  return NC_BIKE[sp] = { rw, seat, front, hands, handW, crank, rear: V3(0, rw, crank.z - .36), fwh: V3(0, rw, front.z + .19), geo: {} };
}
function ncBike(sp, col) {   // 반환: { g, wheels, pedals } — 몸체 1개 + 바퀴 2개 + 페달 2개
  const F = ncBikeFit(sp), key = col || '#2f8f5b';
  if (!F.geo[key]) { const W = lin('#f1f2ee'), GR = lin(key), DK = lin('#2f3338'), parts = [], T = (a, b, r, c) => parts.push(vcol(tube(a, b, r), c));
    T(F.crank, F.seat, .019, W); T(F.crank, F.front, .023, GR); T(F.seat, F.front, .017, W); T(F.crank, F.rear, .013, W); T(F.seat, F.rear, .012, W); T(F.front, F.fwh, .017, W);
    T(F.front, V3(0, F.hands.y, F.hands.z), .014, DK); T(V3(-F.handW - .035, F.hands.y, F.hands.z), V3(F.handW + .035, F.hands.y, F.hands.z), .014, DK);
    parts.push(vcol(new THREE.SphereGeometry(.072, 10, 6).scale(.8, .28, 1.25).translate(F.seat.x, F.seat.y + .013, F.seat.z), DK));
    F.geo[key] = THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
    if (!F.wheel) { const wp = [vcol(new THREE.TorusGeometry(F.rw - .014, .017, 6, 24).rotateY(Math.PI / 2), DK)];
      for (let k = 0; k < 6; k++) wp.push(vcol(new THREE.CylinderGeometry(.0035, .0035, (F.rw - .024) * 2, 4).rotateX(k * Math.PI / 6), lin('#c9ccd0')));
      F.wheel = THREE.BufferGeometryUtils.mergeBufferGeometries(wp); F.pedal = vcol(new THREE.BoxGeometry(.06, .014, .042), DK); } }
  const g = new THREE.Group(), body = new THREE.Mesh(F.geo[key], propMat); body.castShadow = true; g.add(body);
  const wheels = [F.rear, F.fwh].map(p => { const w = new THREE.Mesh(F.wheel, propMat); w.position.copy(p); w.castShadow = true; g.add(w); return w; });
  const pedals = [0, 1].map(() => { const p = new THREE.Mesh(F.pedal, propMat); g.add(p); return p; });
  return { g, wheels, pedals };
}
const _ncv = new THREE.Vector3();
function ncPedals(av) { ['L', 'R'].forEach((L, i) => { av.rig.B['foot' + L].getWorldPosition(_ncv); av.root.worldToLocal(_ncv); av.pedals[i].position.set(_ncv.x, _ncv.y - .05, _ncv.z + .012); }); }
