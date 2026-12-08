/* =========================================================
   10. 끝 나들목 · 스폰 광장 (도시 쪽, 둑 아래로 판 작은 광장 · 따릉이)
   ========================================================= */
const STATIONS = [], SKATE_SPOTS = [];   // 따릉이 대여소 · 그 옆 인라인 스케이트 대여 부스
/* 따릉이 대여소: 거치대 레일 + 자전거 n대 + 초록 키오스크 + 표지. face: 표지가 보는 쪽 (+1 도시 쪽, -1 강 쪽) */
/* 인라인 스케이트 한 짝 (발끝이 +x): 부츠 · 발목 커프 · 버클 · 프레임 · 바퀴 4개 */
function inlineGeo(col) {
  const dk = lin('#2f3338'), wh = lin('#f2f2f2');
  const p = [vcol(box(.27, .07, .1).translate(.01, .1, 0), col), vcol(box(.17, .12, .1).translate(-.04, .19, 0), col), vcol(box(.11, .14, .105).translate(-.075, .3, 0), col),
    vcol(box(.012, .022, .11).translate(-.05, .33, 0), wh), vcol(box(.012, .022, .11).translate(.02, .2, 0), wh), vcol(box(.26, .035, .02).translate(0, .068, 0), dk)];
  for (const x of [-.1, -.035, .035, .1]) p.push(vcol(new THREE.CylinderGeometry(.035, .035, .024, 10).rotateX(Math.PI / 2).translate(x, .035, 0), wh));
  return THREE.BufferGeometryUtils.mergeBufferGeometries(p);
}
let _skSign = null;
function SKATE_SIGN() {   // 간판 글자
  if (_skSign) return _skSign;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 196; const g = c.getContext('2d');
  g.fillStyle = '#e9634e'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 104px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; g.fillText('인라인 대여', c.width / 2, c.height / 2 + 4);
  const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4;
  return _skSign = new THREE.MeshBasicMaterial({ map: tx });
}
function addStation(s0, su, yc, n, face) {
  const len = n * 1.05 + .4, back = su - .55 * face;
  STATIONS.push({ s: s0 + len / 2, u: su + 1.4 * face });
  for (let i = 0; i < n; i++) { const ss = s0 + .4 + i * 1.05, m = M(ss, su, yc, Math.PI / 2); addVC('flat', ss, bikeGeo(lin('#f3f4f1')).applyMatrix4(m)); for (const z of [-.52, .52]) addVC('flat', ss, wheelGeo().applyMatrix4(new THREE.Matrix4().makeTranslation(0, .33, z)).applyMatrix4(m)); add('flat', ss, box(.08, .75, .08), M(ss, back + .35 * face, yc), lin('#2f8f5b'), { jit: 0 }); }
  add('flat', s0, ribbonGeo(s0, s0 + len, 1, K(Math.min(back, back + .2 * face)), K(Math.max(back, back + .2 * face)), K(yc), K(yc + .12)), null, lin('#2f8f5b'), { jit: 0 });
  const ks = s0 + len + .8; add('flat', ks, box(.55, 1.55, .8), M(ks, su - .2 * face, yc, 0), lin('#2f8f5b'), { jit: .02 }); add('flat', ks, box(.04, .32, .44).translate(-.29 * face, 1.05, 0), M(ks, su - .2 * face, yc, 0), lin('#1c2b24'), { jit: 0 }); addCircle(ks, su - .2 * face, .5);
  SOLIDS.push({ s0, s1: s0 + len, u0: Math.min(su - 1, back - .1), u1: Math.max(su + .4, back + .1) }); CLEAR.push({ s0: s0 - 1, s1: ks + 5, u0: su - 2.2, u1: su + 2 });
  // 인라인 스케이트 대여 부스: 따릉이 키오스크 옆. 줄무늬 차양 · 간판 · 창구, 앞에 2단 진열대에 인라인 진열
  const kb = ks + 3.4, ub = su - .2 * face, mb = M(kb, ub, yc, 0), at = (g, x, y, z) => g.translate(x, y, z).applyMatrix4(mb);
  const W = lin('#f2f0ea'), CO = lin('#e9634e');
  addVC('flat', kb, vcol(at(box(1.3, 2.4, 2.2), 0, 0, 0), W));
  addVC('flat', kb, vcol(at(box(.03, .8, 1.4), .66, 1.0, 0), lin('#2c3238')));          // 창구 (어두운 유리)
  addVC('flat', kb, vcol(at(box(.3, .05, 1.6), .8, .95, 0), W));                     // 창구 선반
  for (let i = 0; i < 6; i++) addVC('flat', kb, vcol(at(box(.95, .07, .4), 1.05, 2.18, -1.0 + i * .4), i % 2 ? W : CO));   // 줄무늬 차양
  addVC('flat', kb, vcol(at(box(.08, .46, 2.3), .6, 2.66, 0), CO));                    // 간판
  { const sg = new THREE.PlaneGeometry(2.2, .42).rotateY(Math.PI / 2); at(sg, .645, 2.66, 0); const sm = new THREE.Mesh(sg, SKATE_SIGN()); scene.add(sm); }
  addVC('flat', kb, vcol(at(box(.42, .55, 2.2), 1.08, 0, 0), lin('#d9d4ca')));          // 진열대 윗단
  addVC('flat', kb, vcol(at(box(.42, .28, 2.2), 1.5, 0, 0), lin('#d9d4ca')));           // 진열대 아랫단
  const SKC = ['#e9634e', '#2f3338', '#8fd0bf', '#f4f1ea', '#3e78b8', '#f2c14e', '#c8a2d8', '#2f3338'];
  for (const [x, y] of [[1.08, .55], [1.5, .28]]) for (let k = 0; k < 4; k++) { const c = lin(SKC[(k + (y > .4 ? 0 : 3)) % SKC.length]), z = -.78 + k * .52;
    for (const dz of [-.065, .065]) addVC('flat', kb, at(inlineGeo(c), x - .02, y, z + dz)); }
  SOLIDS.push({ s0: kb - 1.2, s1: kb + 1.2, u0: ub - 1.75, u1: ub + .7 });
  SKATE_SPOTS.push({ s: kb, u: su + 1.4 * face });
}
/* 다리 밑 밤 조명: 길이 지나가는 다리마다 상판 아래 천장등 + 땅의 불빛, 방화대교 밑 공터에는 가로등 */
function buildUnderLights() {
  const H = { banghwa: 18.2, magok: 15.6, mapo: 17, hangang: 17, rail: 15.6, banpo: 20.6 };
  for (const [k, y] of Object.entries(H)) { const s0 = BRIDGE_S[k]; if (s0 < S0 || s0 > ENDC.p1[0]) continue;
    const us = s0 < WEST_S ? [westU(s0) - 2.5, westU(s0) + 2.5] : [WALK[0] + 1, (WALK[1] + BIKE[0]) / 2, BIKE[1] - 1];
    const u = us.reduce((a, b) => a + b, 0) / us.length, m = M(s0, u, y);   // 다리마다 천장등 하나, 빛은 넓고 은은하게
    add('blamp', s0, box(2.2, .2, .7).translate(0, -.22, 0), m, lin('#fff0d2'), { jit: 0, ao: 0 }); add('flat', s0, box(.1, .3, .1).translate(0, -.05, 0), m, lin('#5d6670'), { jit: 0 }); POOLS.push([s0, u, walkY(s0, u), 22, .55]); }
  for (const [s, u] of [[-40, 22], [-14, 30], [8, 14], [30, 4], [48, -10], [66, -22], [86, -12], [-60, 46], [-36, 52], [0, 38], [-74, 80]]) addLamp(s, u, .9);   // 공터 · 평상 · 편의점 주변
}
function buildStations() {   // 길 곳곳의 대여소 (길 안쪽 화단 자리)
  { const s0 = 8, su = westU(s0 + 4) + 7; addStation(s0, su, 0, 6, -1); }
  for (const s0 of [296, 722, 1036, 2122, 2431 + HO, 3172 + HO, BO + 2380]) addStation(s0, BIKE[1] + 2.3, YB(s0), 5, -1);
}
function buildSpawn() {
  const T = START_N, u0 = SPAWN.u0, w = TUN.w, yc = TUN.cityY, h = TUN.h, uw = u0 - 1.02;
  buildNadeul(T, 'start');
  CLEAR.push({ s0: T - 40, s1: T + 40, u0: u0 - 2, u1: u0 + 46 });
  // 옹벽 (도로 밑) + 통로 입구 테두리 + 위 난간
  for (const [a, b] of [[T - 40, T - w], [T + w, T + 40]]) add('flat', a, ribbonGeo(a, b, 1, K(uw), K(uw), x => plazaY(x, u0 - 1) - .2, K(H_LEV + .02)), null, C.granite, { jit: .03, ao: .2 });
  add('flat', T, ribbonGeo(T - w - .01, T + w + .01, 1, K(uw), K(uw), K(yc + h), K(H_LEV + .02)), null, C.granite, { jit: .03, ao: .2 });
  add('flat', T, ribbonGeo(T - 40, T + 40, 1, K(uw - .5), K(uw), K(H_LEV + 1), K(H_LEV + 1)), null, C.granite2, { jit: .02 });
  add('flat', T, ribbonGeo(T - 40, T + 40, 1, K(uw), K(uw), K(H_LEV), K(H_LEV + 1)), null, C.granite2, { jit: .02 });
  for (const sd of [-1, 1]) add('flat', T, box(.7, h + .5, .9), M(T + sd * (w + .35), u0 - .55, yc - .1), lin('#9aa1a7'), { jit: .02 });
  add('flat', T, box(.9, .6, 2 * w + 1.4).translate(0, h, 0), M(T, u0 - .55, yc, 0), lin('#9aa1a7'), { jit: .02 });
  if (0) { const sg = null; const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshStandardMaterial({ map: sg, roughness: .7 })); p.applyMatrix4(M(T, u0 - .08, yc + h + 1.1, -Math.PI / 2)); scene.add(p); }
  // 옹벽 위 산울타리 · 가로수, 벽을 타고 내려오는 담쟁이
  for (let x = T - 39; x < T + 39; x += RR(1.8, 2.8)) if (Math.abs(x - T) > w + 1) addBush(x, uw - 1.4, RR(.7, 1.0), null, H_LEV);
  for (let x = T - 36; x < T + 37; x += RR(6, 9)) addTree(x, uw - 4.5 + RR(-.6, .6), 'green', RR(.85, 1.05), H_LEV);
  for (let x = T - 38; x < T + 38; x += RR(2.5, 7)) {   // 담쟁이: 위에서 흘러내리는 불규칙한 덩어리
    if (Math.abs(x - T) < w + 2.5) continue; const dn = RR(2, H_LEV - plazaY(x, u0 - 1) - 1), wd = RR(1.2, 3.2), n = Math.round(wd * dn * 2.2);
    for (let k = 0; k < n; k++) { const q = Math.pow(R(), .8), yy = H_LEV + .2 - q * dn, xx = x + (R() - .5) * wd * (1 - q * .55), sc = RR(.22, .42) * (1 - q * .35); add('flat', xx, blob(k % 7, 0).clone().scale(sc * 1.2, sc, sc * .35), M(xx, uw + .12, yy, R() * 6.3), pick(LEAF.green).clone().multiplyScalar(RR(.85, 1.1)), { jit: .08, ao: 0 }); }
  }
  // 광장에서 도시로 이어지는 길 (걸어가지는 못해도 길 따라 온 것처럼 보이게)
  const pathTo = (pts, wd) => { const g = []; for (let i = 0; i < pts.length - 1; i++) { const [a0, b0] = pts[i], [a1, b1] = pts[i + 1], n = Math.ceil(Math.hypot(a1 - a0, b1 - b0) / 2); for (let k = 0; k < n; k++) { const t = k / n; g.push([lerp(a0, a1, t), lerp(b0, b1, t)]); } } g.push(pts[pts.length - 1]);
    const pos = [], A = V3(); for (let i = 0; i < g.length; i++) { const [ps, pu] = g[i], [qs, qu] = g[Math.min(i + 1, g.length - 1)], [rs, ru] = g[Math.max(i - 1, 0)]; let ts = qs - rs, tu = qu - ru; const l = Math.hypot(ts, tu) || 1; ts /= l; tu /= l;
      for (const k of [-1, 1]) { const ss = ps - tu * wd * k, uu = pu + ts * wd * k; P(ss, uu, groundY(ss, uu) + .06, A); pos.push(A.x, A.y, A.z); } }
    const idx = []; for (let i = 0; i < g.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); add('flat', T, ge, null, lin('#cbbfae'), { jit: .03, ao: 0 }); };
  pathTo([[T + 4, u0 + 12], [T + 8, u0 + 24], [T + 18, u0 + 36], [T + 34, u0 + 46], [T + 60, u0 + 52]], 1.6);
  pathTo([[T - 8, u0 + 10], [T - 18, u0 + 18], [T - 30, u0 + 30], [T - 46, u0 + 38], [T - 70, u0 + 44]], 1.4);
  // 비탈 나무 · 덤불 (불규칙)
  const pl = []; for (let i = 0; i < 900 && pl.length < 34; i++) { const ss = T + RR(-40, 40), uu = u0 + RR(4, 46), y = plazaY(ss, uu); if (y < yc + .8 || y > H_LEV - .2 || !inPlaza(ss, uu)) continue; if (pl.some(p => Math.hypot(p[0] - ss, p[1] - uu) < RR(5, 9))) continue; pl.push([ss, uu]); if (R() < .7) addTree(ss, uu, R() < .3 ? 'deep' : 'green', RR(.8, 1.15), y); else addBush(ss, uu, RR(.8, 1.3), null, y); }
  // 광장 나무 (둥근 틀 + 격자 덮개, 불규칙하게)
  for (const [ds, du] of [[-9.5, 7.5], [10.5, 9], [-2.5, 13.5], [7, 15.5], [-11, 15]]) { const ps = T + ds + RR(-1, 1), pu = u0 + du + RR(-1, 1); add('flat', ps, cyl(1.1, 1.1, .12, 16), M(ps, pu, yc), lin('#8d8f8c'), { jit: .02 }); add('flat', ps, cyl(.95, .95, .02, 16).translate(0, .12, 0), M(ps, pu, yc), lin('#3d3f42'), { jit: 0 }); addTree(ps, pu, R() < .4 ? 'deep' : 'green', RR(.85, 1.05), yc); }
  // 벤치 (광장 가장자리, 가운데를 보게) · 가로등
  for (const [ds, du, r] of [[-13, 8, Math.PI], [-13, 13, Math.PI], [13, 12, 0], [-4, 17.5, -Math.PI / 2], [3, 17.5, -Math.PI / 2]]) addBench(T + ds, u0 + du, r, yc);
  // 광장 가로등 더 (가장자리 · 입구 · 길), 통로 입구 조명
  for (const [ds, du] of [[-8, 1.5], [8, 1.5], [-22, 10], [22, 8], [-6, 26], [10, 30], [24, 24], [-26, 22]]) addLamp(T + ds, u0 + du, .9);
  POOLS.push([T, u0 + .5, yc, 6]);
  for (const [ds, du] of [[-15, 3], [15, 15], [-15, 17], [0, 19]]) { const gy = groundY(T + ds, u0 + du); add('flat', T + ds, cyl(.12, .075, 6, 10), M(T + ds, u0 + du, gy), C.pole, { jit: .02 }); add('lamp', T + ds, box(.5, .05, .5).translate(0, 6, 0), M(T + ds, u0 + du, gy), lin('#fff1d6'), { jit: 0, ao: 0 }); addCircle(T + ds, u0 + du, .2); }
  // 화단 (입구 왼쪽)
  { const ps = T - 7, pu = u0 + 2.6, w2 = 5, d2 = 2.6; add('flat', ps, box(w2, .5, d2), M(ps, pu, yc, Math.PI / 2), C.granite2, { jit: .03 }); add('flat', ps, box(w2 - .3, .06, d2 - .3), M(ps, pu, yc + .5, Math.PI / 2), lin('#6b5a44'), { jit: .05 }); SOLIDS.push({ s0: ps - w2 / 2, s1: ps + w2 / 2, u0: pu - d2 / 2, u1: pu + d2 / 2 }); for (let k = 0; k < 5; k++) addBush(ps + RR(-2, 2), pu + RR(-.6, .6), RR(.5, .8), null, yc + .5); }
  // 따릉이 대여소: 입구 오른쪽 (스폰하면 바로 오른쪽 앞에 보이게)
  addStation(T + 4.6, u0 + 1.9, yc, 6, 1);
}

