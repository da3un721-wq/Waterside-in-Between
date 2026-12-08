/* =========================================================
   9. 나들목 세트: 화강석 입구 · 실제 통로 · 계단식 쉼터 · 캐노피 · 맞은편 전망데크(계단 포함)
   ========================================================= */
const tunLight = [];
/* strip running along u between (s0, yA(u)) and (s1, yB(u)): tunnel floors, walls and ceilings that follow the sagging floor */
function uRib(s0, s1, uA, uB, yA, yB, col, o) { const n = Math.max(1, Math.ceil((uB - uA) / 1.5)), pos = [], a = V3(), b = V3(), c = V3(), d = V3();
  for (let i = 0; i < n; i++) { const ua = lerp(uA, uB, i / n), ub = lerp(uA, uB, (i + 1) / n); P(s0, ua, yA(ua), a); P(s1, ua, yB(ua), b); P(s1, ub, yB(ub), c); P(s0, ub, yA(ub), d); pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add((o && o.key) || 'flat', s0, g, null, col, o || { jit: .02, ao: 0 }); }
function buildNadeul(ts, kind) {
  const withDeck = kind === 'mid', uL = leveeU(ts), u5 = uL + 5, uE = uL + TUN.len, w = TUN.w, h = TUN.h, F = u => tunFloor(ts, u), Fh = u => tunFloor(ts, u) + h;
  CLEAR.push({ s0: ts - 18, s1: ts + 18, u0: uL - 3.5, u1: uE + 2, noFence: withDeck });
  // 통로: 바닥이 살짝 내려갔다 올라오는 길고 좁은 통로 (벽 · 천장 · 파란 띠 · 천장등)
  uRib(ts - w, ts + w, u5 - .8, uE, F, F, lin('#c9a690'), { jit: .03, ao: 0, key: 'vlit' }); uRib(ts - w, ts + w, uL - 1, u5 - .8, F, F, lin('#c9a690'), { jit: .03, ao: 0 });
  for (const sd of [-1, 1]) {
    uRib(ts + sd * w, ts + sd * w, u5 - .8, uE, F, Fh, lin('#e9e6df'), { jit: .02, ao: 0, key: 'vlit' });
    uRib(ts + sd * (w - .02), ts + sd * (w - .02), u5 - .8, uE, u => F(u) + .9, u => F(u) + 1.15, lin('#3e78b8'), { jit: 0, ao: 0 });
    uRib(ts + sd * (w - .02), ts + sd * (w - .02), u5 - .8, uE, F, u => F(u) + .25, lin('#b9b3a8'), { jit: 0, ao: 0 });
  }
  uRib(ts - w, ts + w, u5, uE, Fh, Fh, lin('#d9d6cf'), { jit: .02, ao: 0, key: 'vlit' });
  for (let u = u5 + 2; u < uE - 1; u += 3.4) add('lamp', ts, box(.18, .04, 1.8).translate(0, -.05, 0), M(ts, u, Fh(u), Math.PI / 2), lin('#fff4dc'), { jit: 0, ao: 0 });
  if (kind !== 'start') {   // 도시 쪽 끝: 막힌 벽 + 안내판 (끝 나들목은 그 전에 스폰으로 돌아감)
    add('flat', ts, ribbonGeo(ts - w, ts + w, 1, K(uE - .02), K(uE - .02), K(F(uE)), K(Fh(uE))), null, lin('#e9e6df'), { jit: .02 });
  }
  // 입구 (화강석 헤드월 · 날개벽)
  add('flat', ts, box(1.2, H_LEV * .7, 2 * w + 4.2).translate(0, h, 0), M(ts, u5 - .2, 0, 0), C.granite, { jit: .03, ao: .2 });
  for (const sd of [-1, 1]) uRib(ts + sd * (w + .27), ts + sd * (w + .27), uL - .6, uL + RUN, K(-.05), u => Math.max(.4, _groundY0(ts + sd * (w + .9), u) + .08), C.granite2, { jit: .03, ao: .2 });   // 낮은 옹벽 (둑 경사를 따라)
  // 계단식 쉼터 (양옆, 둑에 파 넣은 돌계단 + 나무 좌판 + 위쪽 화분)
  if (kind !== 'start') for (const sd of [-1, 1]) {
    const s0 = ts + sd * (w + 1.1), s1 = ts + sd * 17, lo = Math.min(s0, s1), hi = Math.max(s0, s1);
    for (let i = 0; i < 5; i++) {
      const ua = uL + i * 1.05, ub = ua + 1.05, y = .45 * (i + 1);
      add('flat', lo, ribbonGeo(lo, hi, 1, K(ua), K(ub), K(y), K(y)), null, i % 2 ? C.granite : lin('#d3ccbf'), { jit: .03, ao: 0 });
      add('flat', lo, ribbonGeo(lo, hi, 1, K(ua), K(ua), K(y - .45), K(y)), null, C.granite2, { jit: .02, ao: 0 });
      add('flat', lo, ribbonGeo(lo + .3, hi - .3, 1, K(ua + .05), K(ua + .5), K(y + .03), K(y + .03)), null, C.wood, { jit: .05, ao: 0 });
      if (i < 4) for (let s = lo + 1.2; s < hi - 1; s += RR(2.6, 4)) STEP_SEATS.push({ s, u: ua + .35, y: y + .03, gy: y - .42, yaw: yawAt(s) + Math.PI / 2, h: .45 });
    }
    for (let s = lo + 1; s < hi - 1; s += RR(2.5, 4)) addBush(s, uL + 5.6, RR(.6, .9), null, 2.25);
    add('flat', lo, ribbonGeo(lo, hi, 1, K(uL + 5.25), K(uL + 5.25), K(2.25), K(H_LEV * .5)), null, C.granite2, { jit: .02, ao: 0 });
    SITZ.push((s, u) => { if (s <= lo || s >= hi || u <= uL || u >= uL + 5.25) return null; const k = Math.min(4, Math.floor((u - uL) / 1.05)); return { s, u: uL + k * 1.05 + .35, y: .45 * (k + 1) + .03, gy: .45 * k, h: .45, yaw: yawAt(s) + Math.PI / 2 }; });
    for (const sx of [lo, hi]) uRib(sx, sx, uL, uL + 5.25, K(0), u => Math.max(.6, _groundY0(sx, u) + .15), C.granite2, { jit: .03, ao: .15 });   // 양 끝 옹벽 (둑에 묻히지 않게)
    STANDS.push({ s0: lo, s1: hi, u0: uL, u1: uL + 5.25 });
    RAISE((s, u) => (s > lo && s < hi && u > uL && u < uL + 5.25) ? .45 * Math.min(5, Math.floor((u - uL) / 1.05) + 1) : null);
  }
  // 캐노피 (구멍 뚫린 금속, 곡선 지붕)
  if (kind !== 'start') { const cw = 36, n = 12; for (let i = 0; i < n; i++) { const s0 = ts - cw / 2 + i * cw / n, s1 = s0 + cw / n - .15, y = 6.4 + Math.sin(i / (n - 1) * Math.PI) * .7; add('flat', s0, ribbonGeo(s0, s1, cw / n, K(uL - 2.4), K(uL + 5.8), K(y - .4), K(y + .3)), null, lin('#c4c9ce'), { jit: .02, ao: .1 }); }
    for (const s of [ts - 16, ts - 8, ts + 8, ts + 16]) { add('flat', s, cyl(.1, .1, 6.6), M(s, uL - 2.2, 0), lin('#9aa0a6'), { jit: 0 }); addCircle(s, uL - 2.2, .2); } }
  uRib(ts - w - .3, ts + w + .3, u5 - .25, uL + RUN, u => Math.max(h + .05, _groundY0(ts + w + 1, u)), u => Math.max(h + .05, _groundY0(ts + w + 1, u)), lin('#6f9a46'), { jit: .05, ao: 0 });   // 통로 위 둑 덮개
  for (const sd of [-1, 1]) { const m = M(ts + sd * (w + .9), u5 - .9, h + .4); add('flat', ts, box(.5, .5, .25), m, lin('#5d6670'), { jit: 0 }); add('lamp', ts, box(.42, .32, .05).translate(0, .09, -.14), m, lin('#fff4dc'), { jit: 0, ao: 0 }); }   // 입구 벽등
  POOLS.push([ts, u5 - 3, 0, 10, .7]); for (let u = u5 + 4; u < uE; u += 10) POOLS.push([ts, u, tunFloor(ts, u), 5, .5]);   // 사람이 드나드는 곳: 전체를 고르게 밝게
  if (kind !== 'start') { for (const ds of [-12, 0, 12]) POOLS.push([ts + ds, uL - 2, groundY(ts + ds, uL - 2), 10, .55]);
    for (let s = ts - 16; s <= ts + 16.1; s += 4) add('lamp', s, box(1.6, .05, .16), M(s, uL + 1.8, 6.2 + Math.sin(((s - ts + 18) / 36) * Math.PI) * .7 - .45, 0), lin('#fff4dc'), { jit: 0, ao: 0 });   // 캐노피 아래 등
    for (const sd of [-1, 1]) for (let s = ts + sd * (w + 2); Math.abs(s - ts) < 17; s += sd * 3.2) add('lamp', s, box(.5, .06, .12), M(s, uL + .2, .5, 0), lin('#fff1d6'), { jit: 0, ao: 0 }); }   // 계단 아래 발밑등
  else for (const [ds, du] of [[-8, -4], [8, -4], [0, -9]]) POOLS.push([ts + ds, uL + du, groundY(ts + ds, uL + du), 9, .8]);
  if (kind !== 'start') crossing(ts);
  if (withDeck) buildViewDeck(ts);
}
const STANDS = [];
/* 나들목 앞: 자전거길을 가로지르는 횡단보도 + 서행 삼각 표시 + 보행자 횡단 표지판 (글자 없는 그림 표지) */
const signPed = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5fbf'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 18); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath(); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(66, 44, 7, 0, 6.3); g.fill(); g.lineWidth = 7; g.strokeStyle = '#111'; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 54); g.lineTo(58, 76); g.lineTo(48, 94); g.moveTo(58, 76); g.lineTo(70, 94); g.moveTo(62, 60); g.lineTo(76, 70); g.moveTo(62, 60); g.lineTo(50, 68); g.stroke();
  g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) g.fillRect(30 + i * 15, 98, 9, 5); });
const signBike = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 6.3); g.fill(); g.fillStyle = '#1f5fbf'; g.beginPath(); g.arc(64, 64, 54, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6;
  g.beginPath(); g.arc(40, 78, 16, 0, 6.3); g.stroke(); g.beginPath(); g.arc(90, 78, 16, 0, 6.3); g.stroke(); g.beginPath(); g.moveTo(40, 78); g.lineTo(58, 52); g.lineTo(80, 52); g.lineTo(90, 78); g.moveTo(58, 52); g.lineTo(66, 78); g.lineTo(80, 52); g.stroke(); });
function crossing(ts) {
  const W0 = WALK[0], W1 = BIKE[1], y = YB(ts) + .052, white = lin('#f4f2ec');
  for (let u = BIKE[0] + .25; u < W1 - .3; u += .9) add('lamp', ts, ribbonGeo(ts - 2.2, ts + 2.2, 1, K(u), K(u + .5), K(y), K(y)), null, white, { jit: 0, ao: 0 });   // 얼룩말 줄
  for (let u = W0 + .25; u < WALK[1] - .2; u += .9) add('flat', ts, ribbonGeo(ts - 2.2, ts + 2.2, 1, K(u), K(u + .5), K(y), K(y)), null, white, { jit: 0, ao: 0 });
  for (const sd of [-1, 1]) for (const k of [0, 1]) { const s0 = ts + sd * (9 + k * 2.6), mid = (BIKE[0] + BIKE[1]) / 2, g = new THREE.BufferGeometry(), A = V3(), B = V3(), Cc = V3();   // 서행 삼각
    for (const lu of [mid - 1.2, mid + 1.2]) { P(s0 + sd * 1.1, lu - .5, y, A); P(s0 + sd * 1.1, lu + .5, y, B); P(s0, lu, y, Cc); g.setAttribute('position', new THREE.Float32BufferAttribute([...A.toArray(), ...B.toArray(), ...Cc.toArray()], 3)); add('lamp', ts, g.clone(), null, white, { jit: 0, ao: 0 }); } }
  for (const [sd, u, tex] of [[-1, BIKE[1] + .9, signPed], [1, WALK[0] - .7, signPed], [-1, BIKE[1] + .9, signBike]]) { const s = ts + sd * (tex === signBike ? 14 : 3.4), gy = groundY(s, u);
    add('flat', s, cyl(.04, .04, 2.6, 6), M(s, u, gy), lin('#9aa1a7'), { jit: 0 }); addCircle(s, u, .15);
    for (const face of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.6, .6), new THREE.MeshStandardMaterial({ map: tex, roughness: .6, transparent: tex === signBike })); p.applyMatrix4(M(s, u, gy + 2.3, face > 0 ? 0 : Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, 0, face * .03))); scene.add(p); } }
}
/* 전망데크: 길과 같은 높이에서 시작해 물 위로 나간 나무 데크 + 물가로 내려가는 계단 + 아래 데크, 사방 난간 · 벤치 · 자전거 거치대 */
function buildViewDeck(ts) {   // 직사각형 전망데크: 길 높이에서 물 위로, 세 면 난간 · 길 쪽 계단 · 강을 보는 벤치 · 퍼걸러
  const a = ts - 11, b = ts + 11, uT = FENCE_U, uO = -13, yT = .45;
  CLEAR.push({ s0: a - 2, s1: b + 2, u0: uO - 1, u1: uT + .5, noFence: true, noRock: true });
  for (let s = a; s < b; s += .55) add('flat', s, ribbonGeo(s, Math.min(b, s + .5), .5, K(uT), K(uO), K(yT), K(yT)), null, R() < .5 ? C.wood : lin('#b48458'), { jit: .06, ao: 0 });
  add('flat', a, ribbonGeo(a, b, 1, K(uT), K(uO), K(yT - .14), K(yT - .14)), null, C.wood2, { jit: .02 });
  add('flat', a, ribbonGeo(a, b, 1, K(uO), K(uO), K(yT - .3), K(yT)), null, C.wood2, { jit: .02 });
  for (let i = 0; i < 2; i++) add('flat', a, ribbonGeo(a + 3, b - 3, 1, K(uT + .45 * (i + 1)), K(uT + .45 * i), K(yT * (1 - (i + 1) / 3)), K(yT * (1 - (i + 1) / 3))), null, C.wood, { jit: .03 });   // 길 → 데크 2단
  for (let s = a + 1; s < b; s += 3.6) for (const u of [uO + .6, (uO + uT) / 2]) add('flat', s, cyl(.18, .18, 2.8, 6), M(s, u, -2.4), C.wood2, { jit: .05 });
  const railLine = (pts, y0) => { for (let i = 0; i < pts.length - 1; i++) { const [s0, u0] = pts[i], [s1, u1] = pts[i + 1], A = P(s0, u0, y0 + 1.0), B = P(s1, u1, y0 + 1.0); add('flat', s0, tube(A, B, .045, 6), null, C.wood, { jit: 0 }); const n = Math.ceil(Math.hypot(s1 - s0, u1 - u0) / 1.4); for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), u = lerp(u0, u1, k / n); add('flat', s, cyl(.035, .035, 1.0, 5), M(s, u, y0), C.dark, { jit: 0 }); } add('flat', s0, tube(P(s0, u0, y0 + .5), P(s1, u1, y0 + .5), .02, 4), null, C.dark, { jit: 0 }); } };
  railLine([[a, uT], [a, uO], [b, uO], [b, uT]], yT);
  for (const x0 of [a + 3, b - 3]) railLine([[x0, uT + .9], [x0, uT]], 0);
  for (const s of [a + 2.6, a + 5.6, ts + 1.5, b - 5.6, b - 2.6]) addBench(s, uO + 1.3, Math.PI / 2, yT);
  for (const u of [uO + 5, uO + 7.5]) { addBench(a + .9, u, 0, yT); addBench(b - .9, u, Math.PI, yT); }
  { const p0 = ts - 4, p1 = ts + 4; for (const s of [p0, p1]) for (const u of [uT - .8, uO + 3.2]) { add('flat', s, box(.2, 2.6, .2), M(s, u, yT), C.wood2, { jit: .05 }); addCircle(s, u, .2); } for (let x = p0 - .3; x <= p1 + .3; x += .6) add('flat', x, box(.12, .14, uT - uO - 3.4), M(x, (uT + uO + 2.4) / 2, yT + 2.6, Math.PI / 2), C.wood, { jit: .05 }); }
  RAISE((s, u) => { if (s > a && s < b && u <= uT + .05 && u > uO) return yT; if (s > a + 3 && s < b - 3 && u > uT && u <= uT + .9) return yT * (u > uT + .45 ? 1 / 3 : 2 / 3); return null; });
  BLOCKS.push((s, u) => { if (s < a - 2 || s > b + 2 || u > uT + 1) return false; if (u < uO + .3) return true; if (u <= uT && (s < a + .3 || s > b - .3)) return true; if (u > uT && u <= uT + .9 && (s < a + 3 || s > b - 3) && s > a && s < b) return true; return false; });
}

