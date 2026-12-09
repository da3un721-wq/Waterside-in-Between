/* =========================================================
   11. 여의도한강공원 (여의나루 앞 광장처럼): 강 쪽 계단 - 자전거길 · 보행로 - 위로 오르는 계단 - 위쪽 피크닉존 (둑 높이의 절반)
       - 물빛광장 (얕은 물놀이장 + 계단식 물길, 물이 계단 따라 길까지 흘러내림) - 뒤쪽 물길 · 산책로 - 둑
   12. 반포한강공원 달빛광장: 물가에서 반원으로 올라가는 큰 관람 계단 (무지개분수를 보는 자리)
   ========================================================= */
const waterTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5fb7cf'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${RR(.12, .35)})`; g.lineWidth = RR(1, 2.5); g.beginPath(); const x = RR(0, w), y = RR(0, h); g.moveTo(x, y); g.bezierCurveTo(x + RR(-30, 30), y + RR(-10, 10), x + RR(-30, 30), y + RR(-10, 10), x + RR(-40, 40), y + RR(-12, 12)); g.stroke(); }
}, true);
const POOLMATS = [], FOUNTAIN_JETS = [], LINKS = [], FOUNTAIN = {}, WMAT = {};
function waterMat(col, op) { const t = waterTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, color: lin(col || '#9fdcea'), roughness: .06, metalness: .1, transparent: true, opacity: op || .82, emissive: lin('#1d4f63'), emissiveIntensity: .25, depthWrite: false }); POOLMATS.push(m); return m; }
const KF = v => typeof v === 'function' ? v : K(v);
function waterRib(s0, s1, uA, uB, y, mat, step) { const m = new THREE.Mesh(ribbonGeo(s0, s1, step || 1, KF(uA), KF(uB), KF(y), KF(y), 6), mat); m.renderOrder = 1; scene.add(m); return m; }
const pave = (s0, s1, u0, u1, y, col, step) => add('flat', s0, ribbonGeo(s0, s1, step || 1, KF(u0), KF(u1), KF(y), KF(y)), null, col, { jit: .04, ao: 0 });
const riser = (s0, s1, u, y0, y1, col) => add('flat', s0, ribbonGeo(s0, s1, 1, K(u), K(u), KF(y0), KF(y1)), null, col, { jit: .03 });
function curbRect(s0, s1, u0, u1, y0, y1, col) { riser(s0, s1, u0, y0, y1, col); riser(s0, s1, u1, y0, y1, col); uRib(s0, s0, u0, u1, K(y0), K(y1), col); uRib(s1, s1, u0, u1, K(y0), K(y1), col);
  pave(s0, s1, u0 - .25, u0, y1, col); pave(s0, s1, u1, u1 + .25, y1, col); uRib(s0 - .25, s0, u0 - .25, u1 + .25, K(y1), K(y1), col); uRib(s1, s1 + .25, u0 - .25, u1 + .25, K(y1), K(y1), col); }
/* 포장 · 계단 자리는 잔디 기복 없이 (지형을 만들기 전에 등록) */
const Yq = n => YO + n, WCH = { s0: Yq(1233), s1: Yq(1239) };   // 여의도 설계 좌표 → 지도 좌표, 가운데 물길
{ const rect = (s0, s1, u0, u1) => (s, u) => s > s0 - 2 && s < s1 + 2 && u > u0 - 2 && u < u1 + 2;
  FLATF.push(rect(Yq(1190), Yq(1282), 20, 66), rect(Yq(1200), Yq(1282), 112, 130), rect(Yq(1146), Yq(1176), 22, 36), rect(148, 180, -28, -7), rect(-36, 0, 18, 40));
  FLATF.push((s, u) => s > Yq(1010) && s < Yq(1450) && Math.abs(u - (leveeU(s) - 15)) < 7);
  FLATF.push((s, u) => s > WCH.s0 - 6 && s < WCH.s1 + 6 && u > 56 && u < 130);
  for (const x of [Yq(1150), Yq(1320)]) FLATF.push((s, u) => Math.abs(s - x) < 3 && u > 18 && u < leveeU(s) - 8); }
DIPS.push({ s0: Yq(1204) - .3, s1: Yq(1268) + .3, u0: STEP_U0 + STEP_W + 10 - .3, u1: STEP_U0 + STEP_W + 34 + .3, y: 4.6 });   // 물빛광장 물놀이장 자리
const MATS = [], STUDENTS = [], SHOP_ITEMS = ['맥주', '컵라면', '치킨'];
function addMat(s, u, r, w, d, col, gy) { gy = gy ?? groundY(s, u); add('flat', s, box(w, .025, d), M(s, u, gy + .01, r), col, { jit: .03, ao: 0 }); for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) add('flat', s, box(.12, .03, .12).translate(x, .01, z), M(s, u, gy, r), col.clone().multiplyScalar(.7), { jit: 0 }); CLEAR.push({ s0: s - w, s1: s + w, u0: u - w, u1: u + w }); return gy; }
/* 편의점 (작은 매점): 유리 앞면 · 간판 띠 · 파라솔 테이블 · 쓰레기통. SHOPS에 등록하면 가까이 갔을 때 '사기' */
function addStore(s7, u7, y, brand, face) {   // face: 앞면이 보는 쪽 (+1 도시 쪽, -1 강 쪽)
  const B = { gs: ['#0f78c8', '#ffffff', 'GS25'], cu: ['#6e2b8f', '#9ad43c', 'CU'] }[brand], m = M(s7, u7, y, face > 0 ? Math.PI : 0);
  CLEAR.push({ s0: s7 - 9, s1: s7 + 12, u0: u7 - 7, u1: u7 + 7 });
  add('flat', s7, box(6, 3.1, 8), m, lin('#f4f2ec'), { jit: .02, ao: .15 }); add('lamp', s7, box(.02, 2, 7).translate(3.02, .5, 0), m, lin('#fff4dc'), { jit: 0, ao: 0 });
  const gl = new THREE.Mesh(box(.06, 2.4, 7.4).translate(3.05, .3, 0), C2.glass); gl.applyMatrix4(m); scene.add(gl);
  add('flat', s7, box(6.8, .35, 8.8).translate(0, 3.1, 0), m, lin(B[0]), { jit: .02 }); add('flat', s7, box(.06, .14, 8.82).translate(3.42, 3.0, 0), m, lin(B[1]), { jit: 0, ao: 0 });
  const sg = signTex(512, 128, B[0], '#ffffff', B[2], 84); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .55), new THREE.MeshStandardMaterial({ map: sg, roughness: .7 })); p.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 3.27, 3.46))); scene.add(p);
  SOLIDS.push({ s0: s7 - 4.1, s1: s7 + 4.1, u0: u7 - 3.1, u1: u7 + 3.1 });
  for (const [ds, du] of [[-5, 5.5], [0, 6], [5, 5.5]]) { const ps = s7 + ds, pu = u7 + face * du, mm = M(ps, pu, y); add('flat', ps, cyl(.04, .04, 2.3), mm, lin('#e4e2dc'), { jit: 0 }); add('flat', ps, new THREE.ConeGeometry(1.35, .55, 8).translate(0, 2.45, 0), mm, lin(B[0]), { jit: .04, ao: .3 }); add('flat', ps, cyl(.45, .45, .04, 12).translate(0, .72, 0), mm, lin('#f2f0ea')); add('flat', ps, cyl(.05, .05, .72, 6), mm, lin('#c9ccd0')); addCircle(ps, pu, .55);
    for (const a of [0, 2.1, 4.2]) { const cs = ps + Math.cos(a) * .85, cu = pu + Math.sin(a) * .85, ra = Math.PI - a; add('flat', cs, box(.42, .05, .42).translate(0, .45, 0), M(cs, cu, y, ra), lin('#f2f0ea')); add('flat', cs, box(.42, .4, .04).translate(0, .47, -.2), M(cs, cu, y, ra), lin('#f2f0ea')); SEATS.push({ s: cs, u: cu, y: y + .45, gy: y, yaw: yawAt(cs) + ra, h: .45 }); } }
  for (const ds of [-7.2, 6.8]) addBin(s7 + ds, u7 + face * 3.4, y);
  SHOPS.push({ s: s7, u: u7 + face * 4.2, y: y + 3.9 });
}

function buildYeouido() {
  const GR = lin('#d8d2c6'), GR2 = lin('#cbc4b6'), STONE = lin('#b9b2a4'), WOOD = C.wood, Y = Yq;
  const W1 = waterMat('#a9e2ee', .74), PLY = 5, top = STEP_U0 + STEP_W;
  // --- 강 쪽 계단: 물가에서 길 높이(1.8m)까지 6단 (계단 위에 서면 '앉기')
  { const s0 = Y(1064), s1 = Y(1396), le = WALK[0] - .3; CLEAR.push({ s0: s0 - 2, s1: s1 + 2, u0: -20, u1: le + .2, noFence: true, noRock: true });
    const sh = s => shoreU(s), dd = s => (le - sh(s)) / 6;
    for (let i = 0; i < 6; i++) { const ua = s => sh(s) + i * dd(s), ub = s => sh(s) + (i + 1) * dd(s), y = .3 * (i + 1);
      pave(s0, s1, ua, ub, y, i % 2 ? GR : GR2, 2); add('flat', s0, ribbonGeo(s0, s1, 2, ua, ua, K(y - .3), K(y)), null, STONE, { jit: .03 });
      if (i > 0) for (let s = s0 + 1.5; s < s1 - 1; s += RR(2.4, 4.2)) STEP_SEATS.push({ s, u: ua(s) + .12, y, gy: y - .3, yaw: yawAt(s) + Math.PI / 2, h: .3 }); }
    add('flat', s0, ribbonGeo(s0, s1, 2, sh, sh, K(-1), K(0)), null, STONE, { jit: .03 });
    for (const ss of [s0, s1]) for (const off of [0, ss === s0 ? -.6 : .6]) uRib(ss + off, ss + off, sh(ss) - .5, le, K(-1), u => .3 * Math.min(6, Math.floor((u - sh(ss)) / dd(ss)) + 1) + .55, STONE);
    RAISE((s, u) => (s > s0 && s < s1 && u > sh(s) && u < le) ? .3 * Math.min(6, Math.floor((u - sh(s)) / dd(s)) + 1) : null);
    SITZ.push((s, u) => { if (s <= s0 || s >= s1 || u <= sh(s) || u >= le) return null; const k = Math.min(5, Math.floor((u - sh(s)) / dd(s))); if (k < 1) return null; return { s, u: sh(s) + k * dd(s) + .12, y: .3 * (k + 1), gy: .3 * k, h: .3, yaw: yawAt(s) + Math.PI / 2 }; }); }
  // --- 길에서 위쪽 피크닉존으로 오르는 넓은 계단 8단 (한 단 1.6m)
  const ua0 = STEP_U0, us0 = Y(1068), us1 = Y(1392), yb = 1.8, sd = STEP_W / STEP_N, rise = (PLY - yb) / STEP_N;
  CLEAR.push({ s0: us0 - 2, s1: us1 + 2, u0: ua0 - .8, u1: top + .5 });
  for (let i = 0; i < STEP_N; i++) { const u0 = ua0 + i * sd, y = yb + rise * (i + 1);
    pave(us0, us1, u0, u0 + sd, y, i % 2 ? GR : GR2); riser(us0, us1, u0, y - rise, y, STONE);
    if (i % 2 === 1) pave(us0 + .4, us1 - .4, u0 + .05, u0 + .6, y + .02, WOOD);
    if (i < STEP_N - 1) for (let s = us0 + 1.5; s < us1 - 1; s += RR(3, 5)) STEP_SEATS.push({ s, u: u0 + sd + .15, y: y + rise, gy: y, yaw: yawAt(s) + Math.PI / 2, h: rise }); }
  for (const ss of [us0, us1]) for (const off of [0, ss === us0 ? -.6 : .6]) uRib(ss + off, ss + off, ua0, top + .6, K(0), u => yb + rise * Math.min(STEP_N, Math.floor((u - ua0) / sd) + 1) + .55, STONE);
  RAISE((s, u) => (s > us0 && s < us1 && u > ua0 && u < top) ? yb + rise * (Math.floor((u - ua0) / sd) + 1) : null);
  SITZ.push((s, u) => { if (s <= us0 || s >= us1 || u <= ua0 || u >= top) return null; const k = Math.floor((u - ua0) / sd); return { s, u: ua0 + k * sd + .15, y: yb + rise * (k + 1), gy: yb + rise * k, h: rise, yaw: yawAt(s) + Math.PI / 2 }; });
  // --- 물빛광장: 계단 위 넓은 돌 광장 + 큰 얕은 물놀이장(바닥분수) + 세 면 앉는 단 + 뒤에서 흘러드는 물길
  const P0 = Y(1204), P1 = Y(1268), Q0 = top + 10, Q1 = top + 34;
  { CLEAR.push({ s0: Y(1190), s1: Y(1282), u0: top - .5, u1: Q1 + 8 });
    const pv = (a1, a2, b1, b2) => { for (let x = a1; x < a2 - .01; x += 3) pave(x, Math.min(a2, x + 3), b1, b2, PLY + .05, (Math.floor((x - Y(1190)) / 3) % 2) ? GR : GR2, 3); };   // 물놀이장 자리는 비워 둠
    pv(Y(1190), Y(1282), top, Q0 - .25); pv(Y(1190), P0 - .25, Q0 - .25, Q1 + 6); pv(P1 + .25, Y(1282), Q0 - .25, Q1 + 6); pv(P0 - .25, P1 + .25, Q1 + .25, Q1 + 6);
    pave(P0, P1, Q0, Q1, PLY - .25, lin('#8fb7c2')); curbRect(P0, P1, Q0, Q1, PLY - .25, PLY + .1, STONE); waterRib(P0, P1, Q0, Q1, PLY - .02, W1);
    for (let k = 1; k < 4; k++) pave(P0 + .5, P1 - .5, lerp(Q0, Q1, k / 4) - .04, lerp(Q0, Q1, k / 4) + .04, PLY - .24, lin('#cfe6ea'));
    const jg = new THREE.CylinderGeometry(.04, .09, 1, 6).translate(0, .5, 0); FOUNTAIN_JETS.mat = new THREE.MeshStandardMaterial({ color: lin('#eef8fc'), transparent: true, opacity: .6, roughness: .1, emissive: lin('#d6eef8'), emissiveIntensity: .25, depthWrite: false });
    for (let i = 0; i < 40; i++) { const x = lerp(P0 + 5, P1 - 5, (i % 10) / 9), u = lerp(Q0 + 4, Q1 - 4, Math.floor(i / 10) / 3), m = new THREE.Mesh(jg, FOUNTAIN_JETS.mat); m.position.copy(P(x, u, PLY)); m.userData = { h: RR(1, 2.4), ph: (i % 10) * .5 + Math.floor(i / 10) }; FOUNTAIN_JETS.push(m); scene.add(m); }
    const tier = (a1, a2, b1, b2, i) => { const y = PLY + .4 * (i + 1); pave(a1, a2, b1, b2, y, i % 2 ? GR : GR2); };
    for (let i = 0; i < 3; i++) { const w = 1.4;   // 서 · 동 · 뒤 세 면
      tier(P0 - w * (i + 1), P0 - w * i, Q0, Q1 + w * (i + 1), i); tier(P1 + w * i, P1 + w * (i + 1), Q0, Q1 + w * (i + 1), i); tier(P0 - w * i, P1 + w * i, Q1 + w * i, Q1 + w * (i + 1), i);
      uRib(P0 - w * i, P0 - w * i, Q0, Q1 + w * i, K(PLY), K(PLY + .4 * (i + 1)), STONE); uRib(P1 + w * i, P1 + w * i, Q0, Q1 + w * i, K(PLY), K(PLY + .4 * (i + 1)), STONE); riser(P0 - w * i, P1 + w * i, Q1 + w * i, PLY, PLY + .4 * (i + 1), STONE);
      riser(P0 - w * (i + 1), P0 - w * i, Q0, PLY, PLY + .4 * (i + 1), STONE); riser(P1 + w * i, P1 + w * (i + 1), Q0, PLY, PLY + .4 * (i + 1), STONE);
      for (let u = Q0 + 1.5; u < Q1 - 1; u += RR(3, 4.5)) { STEP_SEATS.push({ s: P0 - w * i - .35, u, y: PLY + .4 * (i + 1), gy: PLY + .4 * i, h: .4, yaw: yawAt(P0) + Math.PI }); STEP_SEATS.push({ s: P1 + w * i + .35, u, y: PLY + .4 * (i + 1), gy: PLY + .4 * i, h: .4, yaw: yawAt(P1) }); } }
    for (let i = 0; i < 3; i++) waterRib(WCH.s0, WCH.s1, Q1 + 1.4 * i, Q1 + 1.4 * (i + 1), PLY + .4 * (i + 1) + .03, W1);   // 물이 단을 타고 흘러듦
    const tierY = (s, u) => { const w = 1.4; let k = -1; if (s < P0 && s > P0 - 4.2 && u > Q0 && u < Q1 + 4.2) k = Math.floor((P0 - s) / w); else if (s > P1 && s < P1 + 4.2 && u > Q0 && u < Q1 + 4.2) k = Math.floor((s - P1) / w); else if (s >= P0 - 4.2 && s <= P1 + 4.2 && u >= Q1 && u < Q1 + 4.2) k = Math.floor((u - Q1) / w); if (k < 0) return null; if (u > Q1) k = Math.max(k, Math.floor((u - Q1) / w)); return Math.min(2, k); };
    RAISE((s, u) => { const k = tierY(s, u); return k === null ? (s > P0 && s < P1 && u > Q0 && u < Q1 ? PLY - .2 : null) : PLY + .4 * (k + 1); });
    SITZ.push((s, u) => { const k = tierY(s, u); if (k === null) return null; if (s < P0) return { s: P0 - 1.4 * k - .15, u, y: PLY + .4 * (k + 1), gy: PLY + .4 * k, h: .4, yaw: yawAt(s) + Math.PI }; if (s > P1) return { s: P1 + 1.4 * k + .15, u, y: PLY + .4 * (k + 1), gy: PLY + .4 * k, h: .4, yaw: yawAt(s) }; return { s, u: Q1 + 1.4 * k + .15, y: PLY + .4 * (k + 1), gy: PLY + .4 * k, h: .4, yaw: yawAt(s) - Math.PI / 2 }; });
    for (const [x, u] of [[Y(1194), top + 3], [Y(1278), top + 3], [Y(1194), Q1 + 6], [Y(1278), Q1 + 6]]) { add('flat', x, cyl(.12, .075, 6, 10), M(x, u, PLY), C.pole, { jit: .02 }); add('lamp', x, box(.5, .05, .5).translate(0, 6, 0), M(x, u, PLY), lin('#fff1d6'), { jit: 0, ao: 0 }); addCircle(x, u, .2); }
    for (let i = 0; i < 4; i++) KIDS.push({ s: RR(P0 + 4, P1 - 4), u: RR(Q0 + 3, Q1 - 3), y: PLY - .2 });
  }
  // --- 둑 아래 뒷길(가로수 길) + 동서 물길 (얕은 돌 물길, 징검다리 · 나무다리)
  const backU = s => leveeU(s) - 12, A = Y(1022), B = Y(1440), yAt = (s, u) => baseY(s, u);
  pave(A, B, s => backU(s) - 1.6, s => backU(s) + 1.6, s => yAt(s, backU(s)) + .05, lin('#e2d8c8'), 2);
  for (const sg of [-1, 1]) add('flat', A, ribbonGeo(A, B, 2, s => backU(s) + sg * 1.6, s => backU(s) + sg * 1.75, s => yAt(s, backU(s)) + .09, s => yAt(s, backU(s)) + .09), null, GR2, { jit: .02, ao: 0 });
  CLEARF.push((s, u, m) => s > A - 2 && s < B + 2 && u > backU(s) - 8 - m && u < backU(s) + 2 + m);
  const link = (pts, wd) => { const pos = [], idx = [], v = V3(); let k = 0; for (let i = 0; i < pts.length - 1; i++) { const [sa, ua] = pts[i], [sb, ub] = pts[i + 1], n = Math.ceil(Math.hypot(sb - sa, ub - ua) / 2), ts = sb - sa, tu = ub - ua, l = Math.hypot(ts, tu);
      for (let j = 0; j <= n; j++) { const t = j / n, s = lerp(sa, sb, t), u = lerp(ua, ub, t); for (const q of [-1, 1]) { const ss = s - tu / l * wd * q, uu = u + ts / l * wd * q; P(ss, uu, groundY(ss, uu) + .06, v); pos.push(v.x, v.y, v.z); } if (j < n) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 2; }
      CLEARF.push((s, u, m) => { const ds = sb - sa, du = ub - ua, t = clamp(((s - sa) * ds + (u - ua) * du) / (ds * ds + du * du), 0, 1); return Math.hypot(s - sa - ds * t, u - ua - du * t) < wd + 1 + m; }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); add('flat', pts[0][0], g, null, lin('#e2d8c8'), { jit: .03, ao: 0 }); };
  link([[A - 30, BIKE[1] + .3], [A - 12, backU(A - 12) * .55], [A, backU(A)]], 1.5); link([[B, backU(B)], [B + 12, backU(B + 12) * .55], [B + 30, BIKE[1] + .3]], 1.5);
  for (const x of [Y(1150), Y(1320)]) link([[x, top + .2], [x, backU(x) - 1.6]], 1.4);
  const sA = Y(1076), sB = Y(1386), wu0 = s => backU(s) - 7.2, wu1 = s => backU(s) - 3.6, wy = s => yAt(s, backU(s));
  pave(sA, sB, wu0, wu1, s => wy(s) + .02, lin('#8c8a78'), 2);
  for (const f of [wu0, wu1]) { add('flat', sA, ribbonGeo(sA, sB, 2, f, f, s => wy(s) - .1, s => wy(s) + .22), null, STONE, { jit: .04 }); add('flat', sA, ribbonGeo(sA, sB, 2, s => f(s) - .3, s => f(s) + .3, s => wy(s) + .22, s => wy(s) + .22), null, STONE, { jit: .05, ao: 0 }); }
  waterRib(sA, sB, wu0, wu1, s => wy(s) + .14, W1, 2);
  for (const [ss, dir] of [[sA, -1], [sB, 1]]) { uRib(ss, ss, wu0(ss) - .3, wu1(ss) + .3, K(wy(ss) - .1), K(wy(ss) + .22), STONE);
    for (let k = 0; k < 7; k++) add('flat', ss, blob(k, 1).clone().scale(RR(.5, 1.1), RR(.4, .9), RR(.5, 1)), M(ss + dir * RR(.6, 2), lerp(wu0(ss) - 1, wu1(ss) + 1, R()), wy(ss) + .1), lin(pick(['#a39b8c', '#b3ab9b', '#8f897c'])), { jit: .06, ao: .2 });
    for (let k = 0; k < 4; k++) addBush(ss + dir * RR(2, 4), lerp(wu0(ss) - 1.5, wu1(ss) + 1.5, R()), RR(.7, 1), null, wy(ss)); }
  const crossings = [Y(1150), Y(1320)];
  for (let s = sA + 14; s < sB - 8; s += RR(18, 34)) { if (crossings.some(x => Math.abs(x - s) < 4) || Math.abs(s - Y(1236)) < 8) continue; for (let k = 0; k < 5; k++) { const u = lerp(wu0(s) - .2, wu1(s) + .2, k / 4); add('flat', s, blob(k, 0).clone().scale(.45, .14, .4), M(s + RR(-.3, .3), u, wy(s) + .16), lin('#c9c2b2'), { jit: .06 }); } }
  for (const s of crossings) { const m = M(s, (wu0(s) + wu1(s)) / 2, wy(s)); add('flat', s, box(2.8, .12, 5.2).translate(0, .3, 0), m, WOOD, { jit: .05 }); for (const x of [-1.35, 1.35]) add('flat', s, box(.08, .9, 5.2).translate(x, .3, 0), m, C.wood2, { jit: .03 }); }
  for (let s = sA; s < sB; s += RR(5, 11)) if (R() < .45 && Math.abs(s - Y(1236)) > 10) addReeds(s, R() < .5 ? wu0(s) + .25 : wu1(s) - .25, 4, 1, wy(s) + .1);
  for (let s = A + 6; s < B - 4; s += RR(7, 12)) { if (crossings.some(x => Math.abs(x - s) < 3.5) || Math.abs(s - Y(1236)) < 32) continue; addTree(s, backU(s) + 3 + RR(0, 1.2), R() < .3 ? 'deep' : 'green', RR(.9, 1.2)); if (R() < .8) addTree(s + RR(-2, 2), backU(s) - 2.6 - RR(0, .6) - 5.2, 'green', RR(.8, 1.05)); }
  for (let s = A + 18; s < B - 10; s += RR(22, 32)) { if (crossings.some(x => Math.abs(x - s) < 5) || Math.abs(s - Y(1236)) < 32) continue; addBench(s, backU(s) - 2.4, Math.PI / 2, wy(s) + .05); }
  for (let s = A + 12; s < B; s += RR(30, 38)) if (Math.abs(s - Y(1236)) > 30) addLamp(s, backU(s) + 2.4, .9);
  // --- 가운데 물길 (역 광장 → 물빛광장): 돌 수로 + 양옆 산책로 + 가로수 줄
  { const cu0 = Q1 + 4.2, cu1 = wu0(Y(1236)), cu2 = wu1(Y(1236)), cu3 = leveeU(Y(1236));
    for (const [a1, a2] of [[cu0, cu1]]) { pave(WCH.s0, WCH.s1, a1, a2, PLY - .15, lin('#8c9a9c')); waterRib(WCH.s0, WCH.s1, a1, a2, PLY + .06, W1); for (const x of [WCH.s0, WCH.s1]) uRib(x, x, a1, a2, K(PLY - .15), K(PLY + .2), STONE); }
    for (const sg of [-1, 1]) { const x0 = sg < 0 ? WCH.s0 - 4 : WCH.s1, x1 = sg < 0 ? WCH.s0 : WCH.s1 + 4; pave(x0, x1, cu0, cu3, PLY + .05, GR); for (let u = cu0 + 4; u < cu3 - 2; u += 7) { if (u > cu1 - 4 && u < cu2 + 4) continue; const tx = sg < 0 ? WCH.s0 - 6.5 : WCH.s1 + 6.5; add('flat', tx, cyl(1, 1, .1, 14), M(tx, u, PLY), lin('#8d8f8c')); addTree(tx, u, 'green', .95, PLY); } }
    CLEAR.push({ s0: WCH.s0 - 9, s1: WCH.s1 + 9, u0: cu0 - 1, u1: cu3 + 1 });
  }
  // --- 역 광장 (둑 아래) + 여의나루역 출구 + 둑을 내려오는 큰 계단 (가운데 물계단)
  { const uL = leveeU(Y(1236)), g0 = GRAND.s0, g1 = GRAND.s1, ps0 = Y(1202), ps1 = Y(1280), pu0 = backU(Y(1236)) + 2;
    for (let x = ps0; x < ps1; x += 3) pave(x, x + 3, pu0, uL, PLY + .05, (Math.floor((x - ps0) / 3) % 2) ? GR2 : lin('#e4ddd0'), 3);
    CLEAR.push({ s0: ps0 - 1, s1: ps1 + 1, u0: pu0 - 1, u1: uL + RUN + 1 });
    for (let i = 0; i < 12; i++) { const ua = uL + i, y = PLY + (H_LEV - PLY) * (i + 1) / 12; pave(g0, g1, ua, ua + 1, y, i % 2 ? GR : GR2); riser(g0, g1, ua, y - (H_LEV - PLY) / 12, y, STONE); }
    for (const x of [g0, g1]) for (const off of [0, x === g0 ? -.6 : .6]) uRib(x + off, x + off, uL, uL + RUN, K(PLY), u => PLY + (H_LEV - PLY) * Math.min(12, Math.floor(u - uL) + 1) / 12 + .6, STONE);
    RAISE((s, u) => (s > g0 && s < g1 && u >= uL && u < uL + RUN) ? PLY + (H_LEV - PLY) * (Math.floor(u - uL) + 1) / 12 : null);
    SITZ.push((s, u) => { if (s <= g0 || s >= g1 || u < uL || u >= uL + RUN) return null; const k = Math.floor(u - uL); if (k < 1) return null; return { s, u: uL + k + .3, y: PLY + (H_LEV - PLY) * (k + 1) / 12, gy: PLY + (H_LEV - PLY) * k / 12, h: (H_LEV - PLY) / 12, yaw: yawAt(s) + Math.PI / 2 }; });
    // 지하철 출구: 유리 지붕 + 내려가는 계단 입구 (광장 동쪽)
    { const ex = Y(1266), eu = uL - 6, m = M(ex, eu, PLY, Math.PI / 2); add('flat', ex, box(5.4, .25, 9).translate(0, 3.1, 0), m, lin('#5d6b77'), { jit: .02 }); const gl = new THREE.Mesh(box(5.2, 2.9, .06).translate(0, .2, -4.4), C2.glass); gl.applyMatrix4(m); scene.add(gl);
      for (const [x, z] of [[-2.6, -4.4], [2.6, -4.4], [-2.6, 4.4], [2.6, 4.4]]) add('flat', ex, box(.12, 3.1, .12).translate(x, 0, z), m, lin('#5d6b77'), { jit: 0 });
      add('flat', ex, box(4.4, .1, 8).translate(0, .02, 0), m, lin('#3a3f45'), { jit: 0 }); for (let k = 0; k < 6; k++) add('flat', ex, box(4.2, .06, .6).translate(0, -.1 * k, 2.6 - k * .7), m, lin('#6b7075'), { jit: 0 });
      add('flat', ex, box(.8, .8, .8).translate(0, 3.6, -4.2), m, lin('#ffffff'), { jit: 0 }); SOLIDS.push({ s0: ex - 4.6, s1: ex + 4.6, u0: eu - 2.8, u1: eu + 2.8 }); }
    for (const [x, u] of [[ps0 + 8, pu0 + 4], [ps1 - 8, pu0 + 4], [ps0 + 8, uL - 3], [ps1 - 18, uL - 3]]) { add('flat', x, cyl(1, 1, .1, 14), M(x, u, PLY), lin('#8d8f8c')); addTree(x, u, R() < .5 ? 'deep' : 'green', 1, PLY); }
    for (const [x, u, r] of [[ps0 + 14, pu0 + 2, -Math.PI / 2], [ps1 - 14, pu0 + 2, -Math.PI / 2], [Y(1226), uL - 1.5, Math.PI / 2], [Y(1246), uL - 1.5, Math.PI / 2]]) addBench(x, u, r, PLY + .05);
  }
  // --- 위쪽 피크닉존: 잔디 + 피크닉 테이블 + 그늘막 + 빈 돗자리(눕기 · 앉기) + 교복 입은 친구들 돗자리, GS25 · 따릉이
  addStore(Y(1160), top + 7, PLY, 'gs', -1); addStation(Y(1172), top + 1.6, PLY, 5, -1);
  const busy = (s, u) => clearAt(s, u, 2.5);
  const zone = () => { const s = RR(Y(1080), Y(1384)); return [s, RR(top + 5, backU(s) - 12)]; };
  for (let i = 0, n = 0; i < 400 && n < 10; i++) { const [s, u] = zone(); if (busy(s, u)) continue; picnicTable(s, u, RR(-.5, .5)); CLEAR.push({ s0: s - 2.4, s1: s + 2.4, u0: u - 2.4, u1: u + 2.4 }); n++; }
  for (let i = 0, n = 0; i < 300 && n < 4; i++) { const [s, u] = zone(); if (busy(s, u)) continue; const m = M(s, u, PLY, R() * 6.3);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) add('flat', s, cyl(.05, .05, 2.6).translate(x, 0, z), m, lin('#d9dde0'), { jit: 0 });
    const g = new THREE.PlaneGeometry(4.6, 4.6, 4, 4).rotateX(-Math.PI / 2); const pp = g.attributes.position; for (let k = 0; k < pp.count; k++) { const x = pp.getX(k), z = pp.getZ(k); pp.setY(k, 2.6 - .35 * (1 - Math.abs(x) / 2.3) * (1 - Math.abs(z) / 2.3)); } add('flat', s, g, m, lin('#f6f4ee'), { jit: .02, ao: .1 });
    CLEAR.push({ s0: s - 3, s1: s + 3, u0: u - 3, u1: u + 3 }); n++; }
  const MC = ['#e8573c', '#3e78b8', '#f2c14e', '#7fb2d9', '#e99aa6', '#7bb38a'].map(lin);
  for (const [s, u, r] of [[P0 - 14, top + 6, .3], [P1 + 14, top + 7, -.2], [P0 - 10, Q1 + 12, .1], [P1 + 12, Q1 + 10, -.4], [Y(1296), top + 14, .6]]) {   // 빈 돗자리: 가서 눕거나 앉기
    const gy = addMat(s, u, r, 2, 2.6, pick(MC), PLY); SEATS.push({ s, u, y: gy + .05, gy, yaw: yawAt(s) + r, h: .48, lie: true });
    SEATS.push({ s: s + .6 * Math.cos(r), u: u - .6 * Math.sin(r), y: gy + .05, gy, yaw: yawAt(s) + r + Math.PI / 2, h: .05 }); }
  for (let i = 0, n = 0; i < 500 && n < 12; i++) { const [s, u] = zone(); if (busy(s, u)) continue; const r = RR(-1, 1), gy = addMat(s, u, r, 2, 2.6, pick(MC), PLY);   // 피크닉존 사이사이 빈 돗자리
    SEATS.push({ s, u, y: gy + .05, gy, yaw: yawAt(s) + r, h: .48, lie: true }); SEATS.push({ s: s + .6 * Math.cos(r), u: u - .6 * Math.sin(r), y: gy + .05, gy, yaw: yawAt(s) + r + Math.PI / 2, h: .05 }); n++; }
  { const s = Y(1186), u = top + 22, gy = addMat(s, u, .2, 4, 4, lin('#4f8fd8'), PLY); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .3, x = s + Math.cos(a) * 1.35, uu = u + Math.sin(a) * 1.35; STUDENTS.push({ s: x, u: uu, y: gy + .05, gy, h: .05, yaw: headingToward(x, uu, s, u) }); } }
  // 화장실
  { const s = Y(1300), u = backU(Y(1300)) - 12; add('flat', s, box(5, 3, 7), M(s, u, PLY, Math.PI / 2), lin('#d9d3c8'), { jit: .02, ao: .15 }); add('flat', s, box(5.6, .3, 7.6).translate(0, 3, 0), M(s, u, PLY, Math.PI / 2), lin('#6b8f6a'), { jit: .02 }); SOLIDS.push({ s0: s - 3.5, s1: s + 3.5, u0: u - 2.5, u1: u + 2.5 }); CLEAR.push({ s0: s - 5, s1: s + 5, u0: u - 4, u1: u + 4 }); }
}
const KIDS = [];

/* 반포 달빛광장: 반원 계단 (물가 무대 → 길 높이까지 8단), 사람들이 빼곡히 앉아 분수를 보는 곳 */
function polarRib(r0, r1, y0, y1, col, a0, a1) { const n = Math.max(8, Math.ceil((a1 - a0) * r1 / 1.5)), pos = [], v = V3(), q = (r, a, y) => { P(FAN.s + r * Math.cos(a), FAN.u + r * Math.sin(a), y, v); return v.toArray(); };
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n); pos.push(...q(r0, a, y0), ...q(r1, a, y1), ...q(r1, b, y1), ...q(r0, a, y0), ...q(r1, b, y1), ...q(r0, b, y0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add('flat', FAN.s, g, null, col, { jit: .03, ao: 0 }); }
function polarWall(r, y0, y1, col, a0, a1) { const n = Math.max(8, Math.ceil((a1 - a0) * r / 1.5)), pos = [], v = V3(), q = (a, y) => { P(FAN.s + r * Math.cos(a), FAN.u + r * Math.sin(a), y, v); return v.toArray(); };
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n); pos.push(...q(a, y0), ...q(b, y0), ...q(b, y1), ...q(a, y0), ...q(b, y1), ...q(a, y1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add('flat', FAN.s, g, null, col, { jit: .03, ao: 0 }); }
const FAN_SEATS = [];
function buildBanpo() {   // 강 → 강 쪽 계단 6단 → 아래 광장 → 반원 관람 계단 8단 → 길 (5m)
  const GR = lin('#d8d2c6'), GR2 = lin('#cbc4b6'), STONE = lin('#b9b2a4'), { r0, dr, n, rise, base, half, sh, band } = FAN, A0 = 0, A1 = Math.PI, Cs = FAN.s, rim = r0 + n * dr, le = WALK[0] - .3;
  CLEAR.push({ s0: Cs - half - 2, s1: Cs + half + 2, u0: sh - 3, u1: le + .2, noRock: true, noFence: true });
  // 강 쪽 계단 (물가 → 아래 광장 1.8m)
  for (let i = 0; i < 6; i++) { const ua = sh + i * 14 / 6, ub = ua + 14 / 6, y = .3 * (i + 1); pave(Cs - half, Cs + half, ua, ub, y, i % 2 ? GR : GR2, 2); riser(Cs - half, Cs + half, ua, y - .3, y, STONE);
    if (i > 0) for (let x = Cs - half + 1.5; x < Cs + half - 1; x += RR(2.6, 4)) STEP_SEATS.push({ s: x, u: ua + .12, y, gy: y - .3, yaw: yawAt(x) + Math.PI / 2, h: .3 }); }
  riser(Cs - half, Cs + half, sh, -1, 0, STONE);
  // 아래 광장 (반원 무대 + 앞 띠)
  pave(Cs - half, Cs + half, sh + 14, FAN.u, base, GR2, 2); polarRib(0, r0, base, base, lin('#c7beb0'), A0, A1);
  polarRib(r0 - .6, r0 - .3, base + .01, base + .01, lin('#a99f8f'), A0, A1);
  // 반원 관람 계단
  for (let i = 1; i <= n; i++) { const ra = r0 + (i - 1) * dr, rb = ra + dr, y = base + rise * i;
    polarRib(ra, rb, y, y, i % 2 ? GR : GR2, A0, A1); polarWall(ra, y - rise, y, STONE, A0, A1);
    if (i % 2 === 0) polarRib(ra + .05, ra + .6, y + .02, y + .02, C.wood, A0 + .01, A1 - .01);
    if (i < n) { const r = ra + dr + .15, m = Math.floor(Math.PI * r / 1.2); for (let k = 1; k < m; k++) { const a = Math.PI * k / m + RR(-.008, .008), x = Cs + r * Math.cos(a), u = FAN.u + r * Math.sin(a), st = { s: x, u, y, gy: y - rise, h: rise, yaw: headingToward(x, u, Cs, FAN.u - 8) }; FAN_SEATS.push(st); } } }
  // 반원 양 옆 끝 (아래 광장을 향한 계단 단면) · 바깥 모서리 옹벽
  const stepAt = d => d < r0 ? base : d > rim ? YB(Cs + d) : base + rise * Math.min(n, Math.floor((d - r0) / dr) + 1);
  for (const sd of [-1, 1]) { const a1 = sd < 0 ? Cs - half : Cs + r0, a2 = sd < 0 ? Cs - r0 : Cs + half; add('flat', a1, ribbonGeo(a1, a2, .4, K(FAN.u), K(FAN.u), K(base - .05), x => stepAt(Math.abs(x - Cs)) + .03), null, STONE, { jit: .03 }); }
  for (const x of [Cs - half, Cs + half]) uRib(x, x, sh - .5, le, K(-1), u => Math.max(fanY(x - Math.sign(x - Cs) * .5, u) ?? 0, groundY(x + Math.sign(x - Cs) * .8, u)) + .5, STONE);
  // 위 테두리 난간 (길 쪽 끝 · 반원 모서리)
  for (let k = 0; k < 40; k++) { const a = A0 + (A1 - A0) * k / 40, b2 = A0 + (A1 - A0) * (k + 1) / 40, p1 = P(Cs + rim * Math.cos(a), FAN.u + rim * Math.sin(a), base + rise * n + 1), p2 = P(Cs + rim * Math.cos(b2), FAN.u + rim * Math.sin(b2), base + rise * n + 1); if (k % 10 === 4 || k % 10 === 5) continue; add('flat', Cs, tube(p1, p2, .04, 5), null, C.dark, { jit: 0 }); add('flat', Cs, tube(p1, p1.clone().setY(p1.y - 1), .03, 4), null, C.dark, { jit: 0 }); }
  // 가로등 · 아래 광장 벤치
  for (const [x, u] of [[Cs - half + 3, FAN.u - 2], [Cs + half - 3, FAN.u - 2], [Cs - half + 3, sh + 15.5], [Cs + half - 3, sh + 15.5]]) { const gy = base; add('flat', x, cyl(.12, .075, 6, 10), M(x, u, gy), C.pole, { jit: .02 }); add('lamp', x, box(.5, .05, .5).translate(0, 6, 0), M(x, u, gy), lin('#fff1d6'), { jit: 0, ao: 0 }); addCircle(x, u, .2); }
  RAISE((x, u) => fanY(x, u));
  SITZ.push((x, u) => { if (Math.abs(x - Cs) > half || u < sh) return null;   // 반포 계단: 서 있는 단의 앞 끝에 앉기
    if (u < sh + 14) { const k = Math.min(5, Math.floor((u - sh) / (14 / 6))); if (k < 1) return null; return { s: x, u: sh + k * 14 / 6 + .12, y: .3 * (k + 1), gy: .3 * k, h: .3, yaw: yawAt(x) + Math.PI / 2 }; }
    if (u < FAN.u) return null; const r = Math.hypot(x - Cs, u - FAN.u); if (r < r0 || r > rim) return null; const k = Math.min(n - 1, Math.floor((r - r0) / dr)), a = Math.atan2(u - FAN.u, x - Cs), rr = r0 + k * dr + .35;
    const ss = Cs + rr * Math.cos(a), uu = FAN.u + rr * Math.sin(a); return { s: ss, u: uu, y: base + rise * (k + 1), gy: base + rise * k, h: rise, yaw: headingToward(ss, uu, Cs, FAN.u - 8) }; });
  { const x = Cs + half - 2, uu = BIKE[1] + 10.4; addStore(x, uu, Math.max(YB(x), groundY(x, uu)), 'cu', -1); }   // CU: 광장 맞은편 길 안쪽 평지, 강을 보게
  GUITAR.s = Cs; GUITAR.u = FAN.u + 6; GUITAR.y = base;
}
const GUITAR = {};
const SEVIT = {};

