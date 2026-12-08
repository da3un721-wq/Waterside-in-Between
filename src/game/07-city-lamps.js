/* =========================================================
   6. levee top · road · street lamps · city · clouds
   ========================================================= */
function buildLeveeTop() {
  const rail = lin('#5c6f80'), par = lin('#c2bdb2');
  add('flat', 0, ribbonGeo(-900, L + 1500, 6, s => leveeU(s) + RUN, s => leveeU(s) + RUN + .5, K(H_LEV + .5), K(H_LEV + .5)), null, par, { jit: .02, ao: 0 });
  add('flat', 0, ribbonGeo(-900, L + 1500, 6, s => leveeU(s) + RUN, s => leveeU(s) + RUN, K(H_LEV - .3), K(H_LEV + .5)), null, par.clone().multiplyScalar(.85), { jit: .02, ao: 0 });
  for (let s = -300; s < L + 300; s += 2.5) add('flat', s, cyl(.04, .04, 1, 5), M(s, leveeU(s) + RUN + .25, H_LEV + .5), rail, { jit: 0, ao: 0 });
  add('flat', 0, ribbonGeo(-300, L + 300, 3, s => leveeU(s) + RUN + .2, s => leveeU(s) + RUN + .3, K(H_LEV + 1.45), K(H_LEV + 1.55)), null, rail, { jit: 0, ao: 0 });
  const lane = lin('#e9e9e4'), yel = lin('#f2c14e');
  for (const [du, c] of [[RUN + 8, lane], [RUN + 13.6, yel], [RUN + 14.2, yel], [RUN + 19.5, lane]]) add('flat', 0, ribbonGeo(-900, L + 1500, 8, s => leveeU(s) + du, s => leveeU(s) + du + .15, K(H_LEV + .03), K(H_LEV + .03)), null, c, { jit: 0, ao: 0 });
  add('flat', 0, ribbonGeo(-900, L + 1500, 8, s => leveeU(s) + RUN + 13.9, s => leveeU(s) + RUN + 13.9, K(H_LEV), K(H_LEV + .8)), null, lin('#c9ccd2'), { jit: .02, ao: 0 });
}
/* 서울 한강공원 가로등: 받침 · 아래가 굵은 진회색 기둥 · 길 쪽으로 뻗은 팔 · 납작한 LED 등기구 */
function addLamp(s, u, arm) {
  const gy = groundY(s, u), m = M(s, u, gy, 0), al = arm ?? 1.35;
  add('flat', s, box(.42, .5, .42), m, C.pole, { jit: .02 });
  add('flat', s, cyl(.12, .075, 8, 10).translate(0, .5, 0), m, C.pole, { jit: .02, ao: 0 });
  add('flat', s, cyl(.13, .13, .32, 10).translate(0, 2.6, 0), m, C.pole, { jit: .02 });
  const a = V3(0, 8.3, 0), b = V3(al * .55, 8.62, 0), c = V3(al, 8.7, 0);
  for (const [p, q] of [[a, b], [b, c]]) add('flat', s, tube(p, q, .055, 6), m, C.pole, { jit: 0 });
  add('flat', s, box(.9, .13, .38).translate(al + .3, 8.62, 0), m, C.pole, { jit: .02 });
  add('lamp', s, box(.78, .03, .3).translate(al + .3, 8.6, 0), m, lin('#fff1d6'), { jit: 0, ao: 0 });
  const p = P(s, u - al - .3, gy); lampSpots.push({ s, x: p.x, y: groundY(s, u - 2), z: p.z }); POOLS.push([s, u - al - .3, walkY(s, u - al - .3), 12, .7]); addCircle(s, u, .3);
}
function buildLamps() {
  for (let s = 8; s < ENDC.p0[0]; s += 32) { if (ALL_TUN.some(n => Math.abs(s - n) < 10) || clearAt(s, LAMP_U, 1)) continue; addLamp(s + RR(-.4, .4), LAMP_U); }
  // 공원 안쪽 가로등: 넓은 잔디 · 광장도 어둡지 않게 (길에서 둑까지 여러 줄)
  for (let s = -100; s < ENDC.p0[0]; s += 30) { const uL = leveeU(s); for (let u = LAMP_U + 11; u < uL - 4; u += 20) { const ss = s + ((u / 20) % 2) * 15 + RR(-2, 2), uu = u + RR(-2, 2);
    if (!plantOK(ss, uu, 2.5) || !walkable(ss, uu) || circles.some(c => Math.hypot(c.s - ss, c.u - uu) < c.r + 2.5) || SOLIDS.some(r => ss > r.s0 - 2 && ss < r.s1 + 2 && uu > r.u0 - 2 && uu < r.u1 + 2)) continue; addLamp(ss, uu, .9); } }
}
/* 도시: 아파트 (발코니 · 창 텍스처) + 유리 커튼월 빌딩 (반사 그라데이션 · 층 띠) + 옥상 설비, 랜드마크 */
let cityMesh = null; const NAMSAN = {};
function building(s, u, ws, du, h, kind, col) {
  const m = M(s, u, H_LEV, 0), roof = lin('#c9c4bb');
  if (kind === 'g') {
    add('flat', s, prism(du + 3, ws + 3, 6, 1.5, 0), m, lin('#d6d1c8'), { jit: .02, ao: .15 });                     // 저층부
    add('glass', s, prism(du, ws, h, Math.min(3, du * .12), 0, 16, 16), m, col, { jit: .02, ao: .05, uv: true });
    add('flat', s, prism(du + .4, ws + .4, 1.6, Math.min(3, du * .12), h), m, lin('#aeb6bd'), { jit: .02, ao: .1 });  // 옥상 테두리
    add('flat', s, box(du * .45, 3.5, ws * .35).translate(du * .1, h, 0), m, roof, { jit: .03 });
    if (R() < .4) add('flat', s, box(du * .25, 7, ws * .2).translate(-du * .15, h, ws * .2), m, lin('#b9bfc5'), { jit: .03 });
  } else {
    add('apt', s, prism(du, ws, h, .6, 0), m, col, { jit: .02, ao: .12, uv: true });
    add('flat', s, prism(du + .3, ws + .3, 1.2, .6, h), m, col.clone().multiplyScalar(.92), { jit: .02, ao: .1 });
    add('flat', s, box(du * .45, 3, ws * .18).translate(0, h + 1.2, ws * .22), m, roof, { jit: .03 }); add('flat', s, box(du * .4, 2.4, ws * .14).translate(0, h + 1.2, -ws * .26), m, roof, { jit: .03 });
  }
}
function buildCity() {
  const APAL = ['#b8bbbe', '#a9adb1', '#c3c5c7', '#9fa3a8', '#b4b1ac', '#bdbfc1', '#a5a8a6'].map(lin), GPAL = ['#9ea8b1', '#aab2ba', '#8f99a3', '#b2b8bd', '#a1a6ab'].map(lin);   // 회색 계열 (밝은 회색 ~ 쥐색, 유리 건물은 푸른 회색)   // 모두 아이보리   // 모두 연한 노랑 계열   // 유리 건물도 아이보리로 통일
  const hr = (south, s) => south ? (s < 330 ? [30, 70] : s < YO + 1000 ? [40, 75] : s < YO + 1460 ? [70, 170] : s < 3050 + HO ? [35, 70] : [55, 110]) : (s < 900 ? [20, 45] : s < YO + 1097 ? [35, 70] : s < 2850 + HO ? [45, 90] : [40, 80]);
  const nearBr = s => Object.values(BRIDGE_S).some(b => Math.abs(s - b) < 32);
  const row = (south, s, r) => { const [a, b] = hr(south, s); let h = RR(a, b) * (r ? 1 : .8); const g = h > 62 && R() < .65; const ws = g ? RR(24, 36) : RR(42, 60), du = g ? RR(22, 30) : RR(13, 16);
    const u = south ? leveeU(s) + RUN + ROADW + 26 + r * 80 + RR(-8, 8) : NORTH - 120 - r * 80 + RR(-8, 8);
    if (south && Math.abs(s - START_N) < 70 && u < SPAWN.u0 + 70) return;
    building(s, u, ws, du, h, g ? 'g' : 'a', g ? pick(GPAL) : pick(APAL)); };
  for (let s = -900; s < L + 1500; s += RR(48, 64)) { if (nearBr(s)) continue; for (let r = 0; r < 4; r++) { row(true, s, r); row(false, s, r); } }
  // 랜드마크 (s를 1/3로 옮김)
  const LM = (s, u, w, h, d, c) => building(s, u, d, w, h, 'g', pick(GPAL));
  add('flat', YO + 960, box(90, 30, 150), M(YO + 960, leveeU(YO + 960) + RUN + 160, H_LEV), lin('#e8e2d4'), { jit: .02, ao: .1 });
  add('flat', YO + 960, new THREE.SphereGeometry(32, 16, 8, 0, 6.3, 0, 1.57), M(YO + 960, leveeU(YO + 960) + RUN + 160, H_LEV + 30), lin('#8fb3a0'), { jit: .02, ao: 0 });
  LM(YO + 1067, leveeU(YO + 1067) + RUN + 290, 34, 333, 30, '#9fb6c6'); LM(YO + 1085, leveeU(YO + 1085) + RUN + 290, 34, 300, 30, '#a8bdca');
  LM(YO + 1233, leveeU(YO + 1233) + RUN + 180, 34, 284, 30, '#9cb3c3'); LM(YO + 1250, leveeU(YO + 1250) + RUN + 180, 30, 220, 28, '#aec1cd');
  add('glass', YO + 1417, prism(24, 32, 249, 6, 0, 16, 16), M(YO + 1417, leveeU(YO + 1417) + RUN + 90, H_LEV), lin('#f3ede1'), { jit: .02, ao: .05, uv: true });   // 63빌딩 (금빛 유리)
  LM(BRIDGE_S.hangang + 31, leveeU(BRIDGE_S.hangang + 31) + RUN + 110, 130, 20, 85, '#8aa3b5');
  for (const [s, h] of [[YO + 1400, 190], [YO + 1420, 170], [YO + 1440, 200]]) LM(s, NORTH - 400, 30, h, 30, '#aab6c0');
  // 롯데월드타워 · 남산 · 산들
  { const m = M(2563 + HO, 900, H_LEV, Math.PI / 4); add('flat', 2563 + HO, new THREE.CylinderGeometry(14, 34, 555, 4).translate(0, 277, 0), m, lin('#c9d3dc'), { jit: .02, ao: 0 }); }
  const hill = (s, u, r, h, c) => add('flat', s, new THREE.SphereGeometry(1, 24, 10, 0, 6.3, 0, 1.57), M(s, u, H_LEV - 2, R() * 6, r, h, r * .75), lin(c), { jit: .03, ao: 0 });
  // 남산 + N서울타워: 건물들과 어울리는 크기, 탑만 안개를 덜 타서 멀리서도 또렷하게
  { const ns = 2560 + HO, nu = -1500, top = H_LEV - 2 + 118; hill(ns, nu, 380, 118, '#7a9a7c');
    const tmat = new THREE.MeshStandardMaterial({ color: lin('#e6e8ea'), roughness: .6, flatShading: true, fog: false }), lmat = new THREE.MeshStandardMaterial({ color: lin('#cfe6ff'), emissive: lin('#cfe6ff'), emissiveIntensity: .2, fog: false }); NAMSAN.lmat = lmat;
    const put = (g, mt) => { const m = new THREE.Mesh(g, mt); m.applyMatrix4(M(ns, nu, top - 3)); scene.add(m); };
    put(cyl(5, 4, 8, 10), tmat); put(cyl(2.6, 1.9, 62, 10).translate(0, 8, 0), tmat); put(cyl(7, 7.8, 3.2, 16).translate(0, 54, 0), tmat); put(cyl(7.8, 7, 5, 16).translate(0, 57.2, 0), tmat);
    put(cyl(7.9, 7.9, .9, 16).translate(0, 59, 0), lmat); put(cyl(5.6, 4, 3, 16).translate(0, 62.2, 0), tmat); put(cyl(.9, .3, 34, 6).translate(0, 65, 0), tmat); }
  hill(-500, NORTH - 500, 300, 125, '#86a080'); hill(BRIDGE_S.hangang - 29, NORTH - 350, 260, 81, '#86a080');
  for (let s = -2500; s < L + 3500; s += 1300) hill(s + RR(-300, 300), -5800 + RR(-500, 500), RR(1800, 2600), RR(600, 836), '#9aa8b6');
  for (let s = -2000; s < L + 3000; s += 1500) hill(s, 5600 + RR(-400, 400), RR(1500, 2100), RR(420, 632), '#a6b2bd');
}
/* cars on the levee-top road */
const cars = [];
let carMesh;
function buildCars() {
  const n = MOBILE ? 40 : 80; carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 1.45, 4.4).translate(0, .72, 0), new THREE.MeshStandardMaterial({ roughness: .5, flatShading: true }), n);
  const cc = ['#f0ede6', '#3a3f45', '#9aa4ab', '#b84a3e', '#2f4f7a'].map(lin);
  for (let i = 0; i < n; i++) { cars.push({ s: RR(-600, L + 900), lane: [RUN + 4.5, RUN + 10.5, RUN + 17, RUN + 23][i % 4], dir: i % 4 < 2 ? 1 : -1, v: RR(15, 24) }); carMesh.setColorAt(i, cc[i % 5]); }
  carMesh.frustumCulled = false; carMesh.castShadow = true; scene.add(carMesh);
}
function updateCars(dt) { cars.forEach((c, i) => { c.s += c.dir * c.v * dt; if (c.s > L + 900) c.s = -600; if (c.s < -600) c.s = L + 900; carMesh.setMatrixAt(i, M(c.s, leveeU(c.s) + c.lane, H_LEV, c.dir > 0 ? 0 : Math.PI)); }); carMesh.instanceMatrix.needsUpdate = true; }
/* 구름: 물길 산책 구름 (블롭 덩어리) */
function buildClouds() {
  const g = []; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, fog: false, emissive: lin('#ffffff'), emissiveIntensity: .1 });
  for (let i = 0; i < 26; i++) {
    const s = RR(-1200, L + 1600), u = RR(-2600, 2200) + (R() < .5 ? -900 : 0), y = RR(320, 640);
    const c = P(s, u, y);
    const n = Math.floor(RR(4, 8)), sc = RR(45, 95);
    for (let k = 0; k < n; k++) {
      const bg = blob(Math.floor(R() * 7), 1).clone(); bg.applyMatrix4(new THREE.Matrix4().compose(c.clone().add(V3(RR(-1.6, 1.6) * sc, RR(-.2, .35) * sc, RR(-.8, .8) * sc)), new THREE.Quaternion(), V3(sc * RR(.8, 1.3), sc * RR(.45, .7), sc * RR(.7, 1.1))));
      g.push(vcol(bg, (x, y2) => lin('#ffffff').multiplyScalar(y2 < c.y - sc * .2 ? .82 : 1)));
    }
  }
  const mesh = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(g), mat); mesh.frustumCulled = false; scene.add(mesh); return mat;
}

function bikeGeo(frame) {
  const parts = [];
  const T = (a, b, r, col) => parts.push(vcol(tube(a, b, r), col));
  const rh = V3(0, .33, -.52), bb = V3(0, .3, 0), st = V3(0, .86, -.16), hd = V3(0, .85, .4), fh = V3(0, .33, .52);
  T(rh, bb, .025, frame); T(rh, st, .02, frame); T(bb, st, .032, frame); T(bb, hd, .036, frame); T(hd, fh, .025, frame);
  T(V3(0, .85, .4), V3(0, 1.0, .38), .025, C.dark); T(V3(-.25, 1.0, .36), V3(.25, 1.0, .36), .02, C.dark);
  const seat = new THREE.SphereGeometry(1, 6, 4); seat.applyMatrix4(new THREE.Matrix4().compose(V3(0, .9, -.18), new THREE.Quaternion(), V3(.09, .04, .14))); parts.push(vcol(seat, C.dark));
  const BC = lin('#d9d6cf');   // 바구니: 바닥 + 네 벽 (속이 빈)
  for (const [w, h, d, x, y, z] of [[.32, .015, .26, 0, .74, .58], [.32, .2, .015, 0, .74, .45], [.32, .2, .015, 0, .74, .71], [.015, .2, .26, -.155, .74, .58], [.015, .2, .26, .155, .74, .58]]) { const g = box(w, h, d); g.translate(x, y, z); parts.push(vcol(g, BC)); }
  return THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
}
function wheelGeo() {
  const parts = [vcol(new THREE.TorusGeometry(.31, .035, 4, 12), C.dark)];
  for (let i = 0; i < 3; i++) { const sp = new THREE.BoxGeometry(.6, .015, .015); sp.rotateZ(i * Math.PI / 3); parts.push(vcol(sp, lin('#c9ccd0'))); }
  const g = THREE.BufferGeometryUtils.mergeBufferGeometries(parts); g.rotateY(Math.PI / 2); return g;
}
function addParkedBike(s, u, rot, frame, lean) {
  const m = M(s, u, walkY(s, u), rot, 1, 1, 1, 0, lean || 0);
  addVC('flat', s, bikeGeo(frame).applyMatrix4(m));
  addVC('flat', s, wheelGeo().applyMatrix4(new THREE.Matrix4().makeTranslation(0, .33, -.52)).applyMatrix4(m));
  addVC('flat', s, wheelGeo().applyMatrix4(new THREE.Matrix4().makeTranslation(0, .33, .52)).applyMatrix4(m));
}
/* gabled tile roof (ref: cozy village houses) over a w x d footprint, local frame m */

