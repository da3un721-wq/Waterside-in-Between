/* =========================================================
   8. 강서: 편의점 공터 · 다리 밑 평상 · 한강헬스장 · 벤치 · 인공암벽장
   ========================================================= */
/* vertical wall at constant s, running along u (ribbonGeo only runs along s) */
function wallU(s, u0, u1, y0, y1, col, o) { const n = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 2)), pos = []; const a = V3(), b = V3(), c = V3(), d = V3();
  for (let i = 0; i < n; i++) { const ua = lerp(u0, u1, i / n), ub = lerp(u0, u1, (i + 1) / n); P(s, ua, y0, a); P(s, ub, y0, b); P(s, ub, y1, c); P(s, ua, y1, d); pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add('flat', s, g, null, col, o || { jit: .02, ao: 0 }); }
const ribS = (s0, s1, ...r) => ribbonGeo(Math.min(s0, s1), Math.max(s0, s1), ...r);
const SHOPS = [];   // 편의점 앞: 가까이 가면 '맥주 · 컵라면 · 치킨 사기'
function addBin(s, u, y) { const m = M(s, u, y); add('flat', s, cyl(.32, .28, .95, 10), m, lin('#5d7c6a'), { jit: .03 }); add('flat', s, cyl(.36, .36, .1, 10).translate(0, .95, 0), m, lin('#3f5a4c'), { jit: 0 }); add('flat', s, cyl(.12, .12, .02, 8).translate(0, 1.06, 0), m, lin('#1f2a24'), { jit: 0 }); addCircle(s, u, .4); BINS.push({ s, u }); }
const BINS = [];
const SEATS = [], STEP_SEATS = [], SITZ = [];   // SEATS: 벤치 · 평상 · 돗자리 (말풍선), STEP_SEATS: 계단 (NPC만), SITZ: 계단 위에 서면 '앉기' (아래 버튼)
BAYS.push({ s0: 202, s1: 238, u1: leveeU(220) + 9 });   // 암벽장 자리 (땅 높이를 먼저 알아야 해서 맨 처음에)   // clickable seats: {s,u,y,yaw,lie}
const RAISE = (fn) => RAISED.push(fn);
const C2 = { glass: new THREE.MeshStandardMaterial({ color: lin('#bcd6e2'), roughness: .08, metalness: .25, transparent: true, opacity: .55 }) };
function boxAt(s, u, y, w, h, d, col, rot, o) { add('flat', s, box(w, h, d), M(s, u, y, rot || 0), col, o || { jit: .03, ao: .25 }); }
function addBench(s, u, rot, gy) {
  gy = gy ?? walkY(s, u); const m = M(s, u, gy, rot);
  for (let i = 0; i < 4; i++) add('flat', s, box(1.7, .05, .1).translate(0, .44, -.2 + i * .13), m, C.wood, { jit: .08 });
  for (let i = 0; i < 3; i++) add('flat', s, box(1.7, .1, .05).translate(0, .62 + i * .14, -.3).applyMatrix4(new THREE.Matrix4().makeRotationX(-.12)), m, C.wood2, { jit: .08 });
  for (const x of [-.72, .72]) { add('flat', s, box(.06, .44, .5).translate(x, 0, 0), m, C.dark, { jit: .02 }); add('flat', s, box(.06, .5, .06).translate(x, .44, -.3), m, C.dark); }
  SEATS.push({ s, u, y: gy + .44, gy, yaw: yawAt(s) + rot, h: .44 }); addCircle(s, u, .7);
}
function picnicTable(s, u, rot) {
  const gy = groundY(s, u), m = M(s, u, gy, rot);
  for (let i = 0; i < 5; i++) add('flat', s, box(1.9, .05, .16).translate(0, .74, -.36 + i * .18), m, C.wood, { jit: .08 });
  for (const z of [-.75, .75]) { for (let i = 0; i < 2; i++) add('flat', s, box(1.9, .05, .14).translate(0, .44, z - .08 + i * .16), m, C.wood2, { jit: .08 }); }
  for (const x of [-.75, .75]) { add('flat', s, box(.06, .06, 1.8).translate(x, .38, 0), m, C.dark); add('flat', s, tube(V3(x, 0, -.6), V3(x, .74, 0), .035, 5), m, C.dark, { jit: 0 }); add('flat', s, tube(V3(x, 0, .6), V3(x, .74, 0), .035, 5), m, C.dark, { jit: 0 }); }
  for (const z of [-.75, .75]) { const fy = yawAt(s) + rot + (z < 0 ? 0 : Math.PI); SEATS.push({ s: s + z * Math.cos(rot), u: u - z * Math.sin(rot), y: gy + .44, gy, yaw: fy, h: .44 }); }
  addCircle(s, u, 1.2);
}
/* 인공암벽 판: 패널 줄눈 + 볼트 구멍 + 작은 홀드 (텍스처), 큰 홀드는 입체로 */
const CLIMB_MAT = ['#8fa3b4', '#b9ad8c', '#94a9a0'].map((base, j) => new THREE.MeshStandardMaterial({ roughness: .85, map: canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${RR(.03, .08)})`; g.fillRect(RR(0, w), RR(0, h), 3, 3); }
  g.strokeStyle = 'rgba(40,45,50,.35)'; g.lineWidth = 2; for (let x = 0; x <= w; x += w / 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = 'rgba(30,30,30,.45)'; for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) g.fillRect(x, y, 2, 2);
  const hc = ['#e8c35a', '#d23c2c', '#2f8f5b', '#3f6f9a', '#e8862e', '#c86fd8', '#f2f0ea', '#222'];
  for (let i = 0; i < 160; i++) { g.fillStyle = hc[Math.floor(R() * hc.length)]; g.beginPath(); g.ellipse(RR(4, w - 4), RR(4, h - 4), RR(3, 7), RR(2.5, 6), RR(0, 3), 0, 6.3); g.fill(); }
}) }));
function buildGangseo() {
  const s7 = -28, u7 = 30, d7 = u7 - 13.2;   // 편의점 (세븐일레븐): 유리 매점 9×6m + 앞·옆 나무 데크 (높이 .5) + 계단 + 파라솔
  CLEAR.push({ s0: s7 - 6, s1: s7 + 26, u0: u7 - 1.5, u1: u7 + 13 });   // 입구 · 데크가 나들목(도시 쪽)을 보게
  const dy = .5, m = M(s7 + 4.5, u7 + 3, dy, Math.PI), F = u7 + 6.4, D = F + 4.8, mu = u => 2 * (u7 + 3) - u;
  add('flat', s7, box(6.2, 3.2, 9.2).translate(-.12, 0, 0), m, lin('#f4f2ec'), { jit: .02, ao: .15 });   // 본체
  add('lamp', s7, box(.02, 2.2, 8.2).translate(3.0, .45, 0), m, lin('#fff4dc'), { jit: 0, ao: 0 });   // 유리 안쪽 밝은 매장
  const gl = new THREE.Mesh(box(.08, 2.6, 8.6).translate(3.12, .25, 0), C2.glass); gl.applyMatrix4(m); scene.add(gl);              // 강 쪽 유리벽
  for (let z = -4.2; z <= 4.3; z += 1.4) add('flat', s7, box(.12, 2.8, .1).translate(3.14, .2, z), m, lin('#2f3338'), { jit: 0 });   // 멀리언
  add('flat', s7, box(6.6, .35, 9.6).translate(0, 3.2, 0), m, lin('#f7f6f2'), { jit: .01 });                                         // 지붕 처마
  for (const [y, c] of [[3.25, '#2f8f5b'], [3.37, '#e8862e'], [3.49, '#d23c2c']]) add('flat', s7, box(.05, .11, 9.62).translate(3.32, y, 0), m, lin(c), { jit: 0, ao: 0 });
  add('flat', s7, box(.06, 2.3, 1.1).translate(3.18, .2, 3.3), m, lin('#3a3f45'), { jit: 0 });                                       // 문
  for (let i = 0; i < 4; i++) add('flat', s7, box(.5, 1.6, 1.6).translate(1.6 - i * .2, .2, -3 + i * 1.9), m, lin(['#d84f3c', '#f2c14e', '#4f8fd8', '#7fbf6a'][i]), { jit: .05 }); // 진열대
  SOLIDS.push({ s0: s7 - .2, s1: s7 + 9.4, u0: u7, u1: u7 + 6.4 });
  const dk = { s0: s7 - 1, s1: s7 + 16 };   // 데크: 입구 앞 + 동쪽 옆, 높이 .5
  for (let x = dk.s0; x < dk.s1; x += .5) add('flat', x, ribbonGeo(x, x + .46, .46, K(x < s7 + 9.6 ? F : u7), K(D), K(dy), K(dy)), null, R() < .5 ? C.wood : lin('#b48458'), { jit: .05, ao: 0 });
  add('flat', s7, ribbonGeo(dk.s0, dk.s1, 1, K(D), K(D), K(0), K(dy)), null, C.wood2, { jit: .02 });
  for (let i = 0; i < 2; i++) add('flat', s7, ribbonGeo(s7 + 3, s7 + 7, 1, K(D + .45 * i), K(D + .45 * (i + 1)), K(dy * (1 - (i + 1) / 3)), K(dy * (1 - (i + 1) / 3))), null, C.wood, { jit: .03 });   // 계단 2단
  for (let x = dk.s0; x <= dk.s1; x += 1.6) { if (x > s7 + 2.6 && x < s7 + 7.4) continue; add('flat', x, cyl(.04, .04, .95, 5), M(x, D - .1, dy), C.dark, { jit: 0 }); }
  add('flat', s7, ribbonGeo(dk.s0, s7 + 2.6, 1, K(D - .1), K(D - .1), K(dy + .9), K(dy + 1)), null, C.wood, { jit: 0 }); add('flat', s7, ribbonGeo(s7 + 7.4, dk.s1, 1, K(D - .1), K(D - .1), K(dy + .9), K(dy + 1)), null, C.wood, { jit: 0 });
  RAISE((x, u) => (x > dk.s0 && x < dk.s1 && u < D && u > (x < s7 + 9.6 ? F : u7)) ? dy : (x > s7 + 3 && x < s7 + 7 && u >= D && u < D + .9) ? dy * (u < D + .45 ? 2 / 3 : 1 / 3) : null);
  BLOCKS.push((x, u) => x > dk.s0 - .2 && x < dk.s1 + .2 && u > D - .1 && u < D + .25 && !(x > s7 + 2.6 && x < s7 + 7.4));
  for (const [ds, du] of [[11.4, 10.6], [14.6, 10.6], [11.4, 13.6], [14.6, 14.6]]) {                                                   // 파라솔 테이블
    const ps = s7 + ds, pu = mu(du + d7), mm = M(ps, pu, dy, 0);
    add('flat', ps, cyl(.04, .04, 2.3), mm, lin('#e4e2dc'), { jit: 0 }); add('flat', ps, new THREE.ConeGeometry(1.35, .55, 8).translate(0, 2.45, 0), mm, lin('#2f8f5b'), { jit: .04, ao: .3 });
    add('flat', ps, cyl(.45, .45, .04, 12).translate(0, .72, 0), mm, lin('#f2f0ea')); add('flat', ps, cyl(.05, .05, .72, 6), mm, lin('#c9ccd0'));
    for (const a of [0, 2.1, 4.2]) { const cs = ps + Math.cos(a) * .85, cu = pu + Math.sin(a) * .85, ra = Math.PI - a; add('flat', cs, box(.42, .05, .42).translate(0, .45, 0), M(cs, cu, dy, ra), lin('#f2f0ea')); add('flat', cs, box(.42, .4, .04).translate(0, .47, -.2), M(cs, cu, dy, ra), lin('#f2f0ea')); SEATS.push({ s: cs, u: cu, y: dy + .45, gy: dy, yaw: yawAt(cs) + ra, h: .45 }); }
    addCircle(ps, pu, .55);
  }
  SHOPS.push({ s: s7 + 4.5, u: D + 1.2, y: dy + 3.9 }); addBin(s7 + 17.5, D - 1, 0); addBin(s7 - 2.2, D - 1, 0);
  for (let i = 0; i < 8; i++) { const s = s7 + 18 + i * .9; add('flat', s, tube(V3(0, 0, 0), V3(0, .75, 0), .03, 5), M(s, mu(7.9 + d7), 0), C.steel, { jit: 0 }); }   // 자전거 거치대
  const sgn = signTex(512, 128, '#f7f6f2', '#2f8f5b', '7-ELEVEN', 72); { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshStandardMaterial({ map: sgn, roughness: .6 })); p.applyMatrix4(M(s7 + 4.5, u7 + 6.25, dy + 3.38, Math.PI / 2)); scene.add(p); }

  // 다리 밑 평상 (앉고 누울 수 있게): 방화대교 그늘 아래
  for (const [s, u, r] of [[44, -18, .06], [61, -25, -.05], [78, -17.5, .09]]) {   // 다리 기둥 앞 공터, 큼지막한 평상 3개 (넓게 띄워서)
    const gy = groundY(s, u), mm = M(s, u, gy, r);
    for (let i = 0; i < 14; i++) add('flat', s, box(3.3, .05, .28).translate(0, .45, -1.95 + i * .3), mm, i % 2 ? C.wood : lin('#b48458'), { jit: .05 });
    add('flat', s, box(3.4, .12, 4.3).translate(0, .3, 0), mm, C.wood2, { jit: .04 });
    for (const x of [-1.55, 0, 1.55]) for (const z of [-2, 2]) add('flat', s, box(.14, .3, .14).translate(x, 0, z), mm, C.wood2);
    SEATS.push({ s, u, y: gy + .48, gy, yaw: yawAt(s) + r, h: .48, lie: true }); CLEAR.push({ s0: s - 3, s1: s + 3, u0: u - 2.5, u1: u + 2.5 }); SOLIDS.push({ s0: s - 2.1, s1: s + 2.1, u0: u - 1.7, u1: u + 1.7 });
  }
  // 방화대교 진입 고가 · 램프
  viaduct([[0, 4, 20.2], [-20, 40, 20], [-39, 76, 19.6], [-75, 148, 19], [-110, 220, 18.5], [-150, 300, 18], [-200, 400, 17]], 15, 1);
  viaduct([[-320, 245, 8.2], [-260, 214, 9.5], [-215, 174, 11], [-169, 160, 12], [-130, 142, 13], [-98, 127, 13.6], [-60, 114, 14.4], [-17, 108, 15], [20, 92, 13.5], [50, 62, 11], [80, 46, 9.2], [100, 40, 8.6]], 5.5);
  viaduct([[-320, 262, 8.2], [-257, 228, 9], [-210, 197, 10], [-167, 177, 10.8], [-130, 157, 11.4], [-105, 144, 11.8], [-57, 131, 12.4], [-28, 124, 12.8], [10, 105, 12], [45, 78, 10.2], [75, 62, 9], [95, 56, 8.6]], 5.5);
  viaduct([[-70, 140, 18.4], [-20, 132, 16], [20, 118, 14], [55, 98, 12], [90, 86, 10], [115, 82, 9.2]], 6);
  viaduct([[-95, 185, 18.2], [-30, 165, 17], [20, 145, 15], [60, 125, 12.5], [100, 112, 10], [130, 106, 9]], 6.5);

  // 한강헬스장: 고무바닥 + 흰 그늘막 + 실외 운동기구 8종
  { const g0 = 150, g1 = 178, ua = -26, ub = -9; CLEAR.push({ s0: g0 - 2, s1: g1 + 2, u0: ua - 2, u1: ub + 1 });
    add('flat', g0, ribbonGeo(g0, g1, 2, K(ua), K(ub), K(.06), K(.06)), null, lin('#4f8a76'), { jit: .03, ao: 0 });
    add('flat', g0, ribbonGeo(g0, g1, 2, K(ua - .15), K(ua), K(.06), K(.06)), null, lin('#e3d9c3'), { jit: 0 }); add('flat', g0, ribbonGeo(g0, g1, 2, K(ub), K(ub + .15), K(.06), K(.06)), null, lin('#e3d9c3'), { jit: 0 });
    for (const s of [g0 + 2, (g0 + g1) / 2, g1 - 2]) for (const u of [ua + 1.5, ub - 1.5]) { add('flat', s, cyl(.09, .09, 3.6, 8), M(s, u, .06), lin('#e9ecef'), { jit: 0 }); addCircle(s, u, .2); }
    for (let i = 0; i < 2; i++) { const s0 = g0 + 2 + i * (g1 - g0 - 4) / 2, s1 = s0 + (g1 - g0 - 4) / 2; const g = ribbonGeo(s0, s1, 1, K(ua + 1.2), K(ub - 1.2), K(3.75), K(3.5)); add('flat', s0, g, null, lin('#f4f3ef'), { jit: .03, ao: .1 }); }
    const FR = lin('#3f8d6b'), FY = lin('#e9b93c'), ST = lin('#c9ced3'), SEAT = lin('#3a3f45');
    const eq = (k, s, u) => { const mm = M(s, u, .06, 0), T = (a, b, r, c) => add('flat', s, tube(V3(...a), V3(...b), r || .05, 6), mm, c || FR, { jit: 0, ao: 0 }); addCircle(s, u, .9);
      if (k === 0) { T([-.5, 0, -.6], [0, 1.9, 0]); T([-.5, 0, .6], [0, 1.9, 0]); T([.5, 0, -.6], [0, 1.9, 0]); T([.5, 0, .6], [0, 1.9, 0]); for (const z of [-.25, .25]) { T([0, 1.9, z], [0, .35, z + .1], .04, ST); add('flat', s, box(.32, .05, .18).translate(0, .32, z + .1), mm, SEAT); } }          // 공중걷기
      if (k === 1) { T([0, 0, 0], [0, 1.2, 0], .07); add('flat', s, cyl(.38, .38, .06).translate(0, .12, .7), mm, FY); T([0, 1.2, 0], [0, 1.2, .55]); T([-.3, 1.2, .55], [.3, 1.2, .55], .04, ST); }                                                     // 허리돌리기
      if (k === 2) { for (const [z, h] of [[-.8, 2.1], [0, 2.4], [.8, 2.0]]) { T([0, 0, z - .4], [0, h, z - .4], .06); T([0, 0, z + .4], [0, h, z + .4], .06); T([0, h, z - .4], [0, h, z + .4], .035, ST); } }                                       // 철봉
      if (k === 3) { for (const x of [-.25, .25]) { T([x, 0, -.9], [x, 1.1, -.9], .05); T([x, 0, .9], [x, 1.1, .9], .05); T([x, 1.1, -.9], [x, 1.1, .9], .035, ST); } }                                                                        // 평행봉
      if (k === 4) { add('flat', s, box(.45, .08, 1.5).translate(0, .45, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(-.3)), mm, SEAT); T([0, 0, -.6], [0, .7, -.6]); T([0, 0, .6], [0, .3, .6]); T([-.2, .55, -.7], [.2, .55, -.7], .035, ST); }   // 윗몸일으키기
      if (k === 5) { add('flat', s, box(.5, .08, .5).translate(0, .5, -.3), mm, SEAT); add('flat', s, box(.5, .6, .08).translate(0, .55, -.55), mm, SEAT); T([0, 0, -.3], [0, .5, -.3]); T([0, .45, -.1], [0, .5, .55]); add('flat', s, box(.5, .4, .06).translate(0, .4, .62), mm, FY); }  // 레그프레스
      if (k === 6) { T([0, 0, 0], [0, 1.9, 0], .07); add('flat', s, new THREE.TorusGeometry(.42, .035, 6, 16).translate(0, 1.5, .12), mm, FY, { jit: 0 }); T([0, 1.5, 0], [0, 1.5, .12], .04, ST); }                                         // 어깨돌리기
      if (k === 7) { T([0, 0, -.4], [0, 1.25, -.4]); T([0, 1.25, -.4], [0, 1.25, .1], .04, ST); for (const x of [-.18, .18]) add('flat', s, box(.18, .06, .5).translate(x, .3, 0), mm, SEAT); }                                                   // 스텝퍼
    };
    [[0, 154, -21], [1, 160, -13], [2, 166, -21], [3, 171, -13], [4, 156, -14], [5, 162, -22.5], [6, 172, -21.5], [7, 168, -13]].forEach(([k, s, u]) => eq(k, s, u));
  }
  // 헬스장 오른쪽: 식탁 벤치 + 강을 보는 벤치 (불규칙한 간격)
  for (const [s, u, r] of [[188, -16, .15], [199, -21, -.2], [211, -14, .05], [224, -20, .3]]) { picnicTable(s, u, r); CLEAR.push({ s0: s - 2.2, s1: s + 2.2, u0: u - 2.2, u1: u + 2.2 }); }
  for (const [s, du] of [[186, 2.5], [195, 1.8], [207, 3.0], [216, 2.2], [229, 2.6], [241, 2.0], [253, 3.2], [266, 2.4], [279, 2.9]]) { const u = shoreU(s) + du + 1.5; addBench(s, u, Math.PI / 2); CLEAR.push({ s0: s - 1.4, s1: s + 1.4, u0: u - 1.4, u1: u + 1.4 }); }
  // 인공암벽장: 둑을 파고 들어간 자리 + 오버행 · 홀드 · 안전매트
  { const a = 202, b2 = 238, uL = leveeU(220), back = uL + 9; CLEAR.push({ s0: a - 2, s1: b2 + 2, u0: uL - 3, u1: back + 1 });
    for (const s of [a, b2]) add('flat', s, box(1.2, H_LEV + .6, back - uL + .8).translate(0, 0, 0), M(s, (uL + back) / 2, 0, Math.PI / 2), C.granite2, { jit: .03, ao: .2 });
    const mm = M((a + b2) / 2, back, 0, 0), HW = (b2 - a) / 2 - 1.2;
    add('flat', a, box(1.2, 15.5, (b2 - a) - 1).translate(-1.0, 0, 0), mm, lin('#8f99a1'), { jit: .03, ao: .1 });                                                                        // 뒤 구조벽
    const panels = [[-HW, -HW / 3, 0, 0], [-HW / 3, HW / 3, .35, 1], [HW / 3, HW, .12, 2]];
    panels.forEach(([z0, z1, tilt, i]) => { const pm = mm.clone().multiply(new THREE.Matrix4().makeRotationZ(-tilt)); add('flat', a, box(.35, 14.5, z1 - z0 - .2).translate(-.2, 0, (z0 + z1) / 2), pm, lin(['#a7b0b8', '#c4b896', '#9fb0bf'][i]), { jit: .04, ao: .1 });
      const cols = ['#e8c35a', '#d23c2c', '#2f8f5b', '#3f6f9a', '#e8862e', '#c86fd8', '#f2f0ea'].map(lin);
      for (let k = 0; k < 90; k++) { const y = RR(.4, 14), z = RR(z0 + .3, z1 - .3), sz = RR(.16, .42); add('flat', a, blob(k % 7, 0).clone().scale(sz * .55, sz, sz), pm.clone().multiply(new THREE.Matrix4().makeTranslation(.02, y, z)), pick(cols), { jit: .05, ao: 0 }); }
      for (let k = 0; k < 3; k++) { const z = lerp(z0, z1, (k + .5) / 3), y = RR(3, 11); add('flat', a, new THREE.TetrahedronGeometry(RR(.7, 1.1)).scale(.5, 1, 1), pm.clone().multiply(new THREE.Matrix4().makeTranslation(.1, y, z)), lin(['#e8e2d2', '#bfc8cf', '#d9c9a5'][k]), { jit: .04, ao: .1 }); }   // 볼륨 (큰 홀드)
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0 - .2, 14.5).rotateY(Math.PI / 2).translate(.005, 7.25, (z0 + z1) / 2), CLIMB_MAT[i]); pl.applyMatrix4(pm); pl.receiveShadow = true; scene.add(pl);
      for (let k = 0; k < 4; k++) { const z = lerp(z0, z1, (k + .5) / 4); add('flat', a, cyl(.012, .012, 14.2), pm.clone().multiply(new THREE.Matrix4().makeTranslation(.12, .2, z)), lin('#e9e4d4'), { jit: 0 }); } });
    add('flat', a, box(1.6, .7, (b2 - a) - 2.5).translate(-.3, 15, 0), mm.clone().multiply(new THREE.Matrix4().makeRotationZ(-.6)), lin('#7f8991'), { jit: .03 });                   // 꼭대기 오버행
    add('flat', a, ribbonGeo(a + 1.2, b2 - 1.2, 1, K(back - 4), K(back - .3), K(.25), K(.25)), null, lin('#3f6fb8'), { jit: .03, ao: 0 });                                                 // 안전매트
    for (let s = a + .6; s < b2; s += 2.2) add('flat', s, cyl(.04, .04, 1.2), M(s, uL - 1.2, 0), C.dark, { jit: 0 });
    add('flat', a, ribbonGeo(a + .6, b2 - .6, 1, K(uL - 1.2), K(uL - 1.2), K(1.1), K(1.2)), null, C.dark, { jit: 0 });
    BLOCKS.push((s, u) => s > a && s < b2 && u > uL - 1.3 && u < uL - 1.0 && Math.abs(s - (a + b2) / 2) > 2);
  }
}

