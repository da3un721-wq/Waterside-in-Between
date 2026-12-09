/* =========================================================
   0. basics + layout of 틈에 있는 물가 (new map, 1/3 length)
   s = distance along the river, west (방화대교 편의점 공터, s=0) → east (광진교 쪽 나들목, s≈2290)
   u = sideways: negative toward the river, positive inland (둑 · 도로 · 도시)
   Everything below is a smooth function of s, so bank, levee, paths and parks flow into each other.
   ========================================================= */
const DEMO = false, demoAuto = () => false;   // 전시용(자동 코스)은 뺐어요. 남은 DEMO 분기는 항상 꺼져 있음
const MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 560;
const Q = MOBILE ? { dpr: Math.min(devicePixelRatio || 1, 1.85), shadow: 2048, grass: .25, npc: 8, bloom: .45, msaa: 4 }   // 폰: 해상도 2배까지 + 계단 현상 줄이기(MSAA)
                 : { dpr: Math.min(devicePixelRatio || 1, 2), shadow: 4096, grass: .8, npc: 18, bloom: .6 };
const HO = 0;   // 여의도 공원 동쪽(한강대교 · 철교 · 반포 …)을 전부 이만큼 뒤로. 여의도 · 마포대교는 YO로 따로 움직임
const L = 3850 + HO, WATER_Y = -0.6, H_LEV = 10, RUN = 12, ROADW = 26, NORTH = -705;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
let _sd = 90217; const R = () => { _sd ^= _sd << 13; _sd >>>= 0; _sd ^= _sd >> 17; _sd ^= _sd << 5; _sd >>>= 0; return _sd / 4294967296; };
const RR = (a, b) => a + R() * (b - a);
const pick = arr => arr[Math.floor(R() * arr.length)];
const lin = h => new THREE.Color(h).convertSRGBToLinear();
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V3(0, 1, 0), ONE = V3(1, 1, 1);
/* smooth value noise (for natural, non-repeating placement) */
const _h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  return lerp(lerp(_h2(ix, iy), _h2(ix + 1, iy), a), lerp(_h2(ix, iy + 1), _h2(ix + 1, iy + 1), a), b); }
const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1 + 5, y * 2.1 + 3) * .3 + vnoise(x * 4.3 + 9, y * 4.3 + 1) * .15;

/* river centerline: gentle bends (radius > 1.3 km so the 700 m wide river never folds) */
function cx(s) { return 110 * Math.sin(s / 600) + 30 * Math.sin(s / 260 + 1); }
function tangent(s) { const e = .5, dx = (cx(s + e) - cx(s - e)) / (2 * e), l = Math.hypot(dx, 1); return [dx / l, -1 / l]; }
function P(s, u, y, out) { out = out || new THREE.Vector3(); const t = tangent(s); return out.set(cx(s) - t[1] * u, y, -s + t[0] * u); }
const yawAt = s => { const t = tangent(s); return Math.atan2(t[0], t[1]); };
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
/* local frame at s: local +z = along s, local +x = toward the river (u-) */
function M(s, u, y, rotY, sx, sy, sz, rx, rz) {
  _e.set(rx || 0, yawAt(s) + (rotY || 0), rz || 0, 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(P(s, u, y), _q, V3(sx ?? 1, sy ?? sx ?? 1, sz ?? sx ?? 1));
}

/* ---------- where things are ---------- */
/* 맵 1.5배: 공원 모양은 그대로 두고 공원 사이 길만 늘림. 여의도 구간은 YO, 반포 구간은 BO 만큼 뒤로 */
const FAR = 500 + HO;   // 반포대교 너머 다리들(잠실 · 올림픽 · 광진 · 강동)을 이만큼 더 멀리
const YO = 303, BO = 1253 + HO;   // YO: 여의도 공원 · 마포대교 위치 (작을수록 방화 쪽). 마포 ↔ 한강대교 = 659m
const BRIDGE_S = { haengju: -560, banghwa: 60, magok: 596, yanghwa: 1147, mapo: YO + 1200, hangang: 2520 + HO, rail: 2910 + HO, banpo: BO + 2270, jamsil: 3853 + FAR, jamsilRail: 3933 + FAR, olympic: 4083 + FAR, gwangjin: 4353 + FAR, gangdong: 4753 + FAR };
const NADEUL = [700, 1014, 2100, 2408 + HO, 3150 + HO], START_N = -66, END_N = BO + 2440;   // 나들목: 가운데 둘은 쉼터 + 전망데크 세트. START_N = 강서 토끼굴 (스폰), END_N = 반포 옆 (들어가면 스폰으로 돌아감)
const ALL_TUN = [START_N, ...NADEUL, END_N];
const S0 = -110, S1 = END_N + 2;                       // walkable along s
const bump = (s, a, b, r) => smooth(a - r, a, s) * (1 - smooth(b, b + r, s));
/* 방화대교 밑 공터: 둑이 안쪽으로 크게 물러나 넓은 공터가 생기고, 길은 다리 밑을 지나 왼쪽(서쪽)으로 휘어 방화 나들목으로 */
const LOT = s => smooth(-400, -330, s) * (1 - smooth(40, 120, s));
/* water edge: narrow paths -5; 강서한강공원 land reaches out into the river; 반포 a little */
const shoreU = s => -5 - 26 * bump(s, 30, 92, 22) - 40 * bump(s, 110, 300, 55) - 12 * bump(s, YO + 1062, YO + 1398, 25) - 8 * bump(s, BO + 2200, BO + 2360, 40) - 47 * bump(s, BO + 2276, BO + 2364, 25);
/* 땅 높이: 여의도 · 반포는 강보다 높게 (강 쪽 계단 - 길 - 계단 - 위쪽 피크닉존 (둑 높이의 절반) - 물길 · 산책로 - 둑) */
const YB = s => 1.8 * bump(s, YO + 1062, YO + 1398, 40) + 5 * bump(s, BO + 2276, BO + 2364, 80);   // 길 높이
const PL = s => 5 * bump(s, YO + 1068, YO + 1392, 12);
const STEP_W = 12.8, STEP_N = 8;                                                 // 길 → 피크닉존 계단: 8단, 한 단 1.6m (넓게)                                     // 여의도 위쪽 피크닉존 높이 (끝은 짧게 떨어짐)
/* 반포 달빛광장: 강 쪽 계단(물 → 1.8m) - 아래 광장 - 반원 관람 계단 8단(→ 길 높이 5m). 크고 깊게 */
const FAN = { s: BO + 2320, u: -40.2, r0: 12, dr: 3.2, n: 8, rise: .4, base: 1.8, half: 42, band: 6 };
FAN.sh = FAN.u - FAN.band - 14;   // 물가 (-60.2)
/* levee foot: narrow 11; under-bridge lot at the west end; 여의도 park; 반포 */
const leveeU = s => 11 + 81 * LOT(s) + 116 * bump(s, YO + 1040, YO + 1420, 70) + 22 * bump(s, BO + 2190, BO + 2370, 40);
/* how much the levee reads as a stone wall (narrow paths) vs a green slope (parks) */
const wallK = s => 1 - Math.max(LOT(s), bump(s, YO + 1040, YO + 1420, 70), bump(s, BO + 2190, BO + 2370, 40));
const parkK = s => Math.max(bump(s, 110, 300, 55), bump(s, YO + 1040, YO + 1420, 70), bump(s, BO + 2190, BO + 2370, 40), LOT(s));
/* lanes (u) — the same everywhere so the path never breaks: walk (brick), bike (gray) */
const WALK = [-2.6, 1.4], BIKE = [1.6, 6.6], LAMP_U = 7.25, FENCE_U = -3.6, STEP_U0 = BIKE[1] + .6;
const fenceOn = s => shoreU(s) > -7.5 && LOT(s) < .3 && !NADEUL.some(n => Math.abs(s - n) < 9);   // rope fence only where the river is right next to the path
/* east end: lanes curve inland into the last 나들목 (a smooth cubic) */
const ENDC = { p0: [BO + 2372, 2.0], p1: [BO + 2416, 2.0], p2: [END_N, 3], p3: [END_N, 11] };
function endCurve(t) { const { p0, p1, p2, p3 } = ENDC, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3; return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]; }
const END_PTS = (() => { const o = []; for (let i = 0; i <= 60; i++) o.push(endCurve(i / 60)); return o; })();
/* west: Catmull-Rom through the old 강서 path (다리 밑 → 공터 옆 → 방화 나들목) */
const WEST_S = 160;
const WEST_PTS = (() => { const C = [[200, 2], [WEST_S, 2], [120, 2.2], [90, 5], [65, 14], [40, 28], [12, 43], [-18, 55], [-42, 65], [-58, 75], [-65, 84], [-66, 92], [-66, 100]], o = [];
  for (let i = 1; i < C.length - 2; i++) { const p0 = C[i - 1], p1 = C[i], p2 = C[i + 1], p3 = C[i + 2]; for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
  o.push([-66, 92]); return o; })();
const polyDist = (PTS, s, u) => { let d = 1e9; for (let i = 0; i < PTS.length - 1; i++) { const [a0, a1] = PTS[i], [b0, b1] = PTS[i + 1], ds = b0 - a0, du = b1 - a1, t = clamp(((s - a0) * ds + (u - a1) * du) / (ds * ds + du * du || 1), 0, 1); d = Math.min(d, Math.hypot(s - a0 - ds * t, u - a1 - du * t)); } return d; };
const distWest = (s, u) => polyDist(WEST_PTS, s, u);
function westU(s) { for (let i = 0; i < WEST_PTS.length - 1; i++) { const [a0, a1] = WEST_PTS[i], [b0, b1] = WEST_PTS[i + 1]; if ((s <= a0 && s >= b0) && a0 !== b0) return lerp(a1, b1, (a0 - s) / (a0 - b0)); } return s > WEST_S ? 2 : 999; }
function distEnd(s, u) { let d = 1e9; for (let i = 0; i < END_PTS.length - 1; i++) { const [a0, a1] = END_PTS[i], [b0, b1] = END_PTS[i + 1], ds = b0 - a0, du = b1 - a1, t = clamp(((s - a0) * ds + (u - a1) * du) / (ds * ds + du * du), 0, 1); d = Math.min(d, Math.hypot(s - a0 - ds * t, u - a1 - du * t)); } return d; }
/* tunnels under the levee and the road */
const TUN = { w: 2.4, len: RUN + ROADW + 18, h: 3.2, cityY: 2.5, dip: 1.4 };   // 좁고 긴 통로, 바닥이 살짝 내려갔다 올라옴 (입구에서 출구가 안 보이게)
const tunnelAt = (s, u) => { for (const ts of ALL_TUN) if (Math.abs(s - ts) < TUN.w && u > leveeU(ts) - 1 && u < leveeU(ts) + TUN.len + 1) return ts; return null; };
function tunFloor(ts, u) { const uL = leveeU(ts), a = uL + 5, b = uL + TUN.len; if (u <= a) return 0; const t = clamp((u - a) / (b - a), 0, 1); return TUN.cityY * t - TUN.dip * Math.sin(Math.PI * t); }
/* 스폰 광장: 강서 토끼굴의 도시 쪽. 넓게 트인 광장, 가장자리는 완만한 녹지 비탈로 도시 높이까지 */
const SPAWN = { s: START_N, u0: leveeU(START_N) + TUN.len };
const inPlaza = (s, u) => Math.abs(s - START_N) < 40 && u > SPAWN.u0 - 1.005 && u < SPAWN.u0 + 46;
const plazaY = (s, u) => lerp(TUN.cityY, H_LEV, Math.max(smooth(17, 36, Math.abs(s - START_N)), smooth(19, 42, u - SPAWN.u0)));

/* rectangles (s0,s1,u0,u1) that keep grass/trees out; solid ones also stop you */
const FLATS = [], SOLIDS = [], FLATF = [], DIPS = [];   // DIPS: {s0,s1,u0,u1,y} 땅을 파 내린 곳 (물놀이장)   // FLATF: (s,u)->true where the lawn must stay flat (paved plazas, paths)
function rectDist(s, u, r) { const ds = Math.max(r.s0 - s, 0, s - r.s1), du = Math.max(r.u0 - u, 0, u - r.u1); return Math.hypot(ds, du); }
const inRect = (s, u, r, m) => rectDist(s, u, r) <= (m || 0);
const onLane = (s, u, pad) => (u > WALK[0] - pad && u < BIKE[1] + pad && s < ENDC.p1[0] + 4 && s > WEST_S - 4) || (s < WEST_S + 4 && distWest(s, u) < 4.7 + pad) || (s > ENDC.p0[0] - 4 && distEnd(s, u) < 4.7 + pad);

/* ground height */
function baseY(s, u) { const yb = YB(s), pl = PL(s); return pl > yb ? lerp(yb, pl, clamp((u - STEP_U0) / STEP_W, 0, 1)) : yb; }
/* 여의나루역에서 둑을 따라 내려오는 큰 계단 (가운데 물계단) */
const GRAND = { s0: YO + 1220, s1: YO + 1252 };
function leveeY(s, u) {
  const uL = leveeU(s), t = clamp((u - uL) / RUN, 0, 1), wk = wallK(s), foot = baseY(s, uL);
  const green = t * t * (3 - 2 * t), wall = t < .72 ? .5 * smooth(0, .72, t) : .5 + .5 * smooth(.72, .86, t);
  const n = (fbm(s * .02, u * .05) - .5) * .9 * (1 - wk) * Math.sin(Math.PI * t);
  return foot + (H_LEV - foot) * lerp(green, wall, wk) + n;
}
function fanY(s, u) {   // 걷는 높이 (계단 · 광장), 반원 바깥 모서리는 null → 지형(길 높이)
  if (Math.abs(s - FAN.s) > FAN.half || u < FAN.sh) return null;
  if (u < FAN.sh + 14) return .3 * Math.min(6, Math.floor((u - FAN.sh) / (14 / 6)) + 1);
  if (u < FAN.u) return FAN.base;
  const r = Math.hypot(s - FAN.s, u - FAN.u); if (r < FAN.r0) return FAN.base; if (r > FAN.r0 + FAN.n * FAN.dr) return null;
  return FAN.base + FAN.rise * Math.min(FAN.n, Math.floor((r - FAN.r0) / FAN.dr) + 1); }
function groundY(s, u) {
  const sh = shoreU(s), uL = leveeU(s);
  if (u < sh) return lerp(-1.7, 0, clamp((u - (sh - 3.2)) / 3.2, 0, 1));
  if (inPlaza(s, u)) return plazaY(s, u);
  for (const d of DIPS) if (s > d.s0 && s < d.s1 && u > d.u0 && u < d.u1) return d.y;
  if (u >= uL && s > GRAND.s0 - .5 && s < GRAND.s1 + .5 && u < uL + RUN) return lerp(PL(s), H_LEV, (u - uL) / RUN) - .05;   // 큰 계단 자리는 둑을 파냄
  if (u >= uL) return u >= uL + RUN ? H_LEV : leveeY(s, u);
  if (Math.abs(s - FAN.s) <= FAN.half && u >= FAN.sh) {   // 반포 달빛광장 아래 지형 (계단보다 살짝 낮게)
    if (u < FAN.sh + 14) return 1.8 * (u - FAN.sh) / 14 - .05; if (u < FAN.u) return FAN.base - .05;
    const r = Math.hypot(s - FAN.s, u - FAN.u); if (r < FAN.r0) return FAN.base - .05; if (r <= FAN.r0 + FAN.n * FAN.dr) return FAN.base + FAN.rise * (r - FAN.r0) / FAN.dr - .05; if (u < WALK[0] - .3) return YB(s); }
  const le = WALK[0] - .3, yb = YB(s);
  if (u < le && yb > .01) return lerp(0, yb, clamp((u - sh) / Math.max(1, le - sh), 0, 1)) - .04;   // 강가 → 길: 계단 아래 경사
  let y = 0; const pk = parkK(s);
  if (pk > .01 && !onLane(s, u, 1.2) && !FLATF.some(f => f(s, u))) y += pk * .25 * (fbm(s * .03, u * .05) - .35) * smooth(sh, sh + 4, u) * (1 - smooth(uL - 4, uL, u));
  const b = baseY(s, u); if (PL(s) > yb + .01 && u > STEP_U0 - .2 && u < STEP_U0 + STEP_W + .2) return b - .04;
  return b + Math.max(y, 0) + .04 * smooth(sh, sh + 1.5, u);
}
/* raised walkable things (decks, steps) register here: {test(s,u)->y|null} */
const RAISED = [];
function walkY(s, u) {
  for (const r of RAISED) { const y = r(s, u); if (y !== null && y !== undefined) return y; }
  { const ts = tunnelAt(s, u); if (ts !== null) return tunFloor(ts, u) + .04; }
  if (onLane(s, u, 0)) return YB(s) + .045;
  return groundY(s, u);
}
const BLOCKS = [];   // functions (s,u)->true where you cannot step (water side, levee, closed ends)
function walkable(s, u) {
  if (s < S0) return false;
  const ts = tunnelAt(s, u);
  if (ts !== null) { if (Math.abs(s - ts) > TUN.w - .35 && u > leveeU(ts) + 4.6) return false; if (ts === START_N) return true; if (ts !== END_N) return u < leveeU(ts) + 4.4; return u < leveeU(ts) + TUN.len - 2.5; }   // 가운데 나들목은 안은 보이되 들어갈 수 없음
  if (inPlaza(s, u)) return plazaY(s, u) < TUN.cityY + .5;
  for (const b of BLOCKS) if (b(s, u)) return false;
  for (const r of RAISED) { const y = r(s, u); if (y !== null && y !== undefined) return true; }
  for (const b of BAYS) if (s > b.s0 + 1.4 && s < b.s1 - 1.4 && u < b.u1 - 1.2 && u > leveeU(s) - .6) return true;
  if (s > S1 - 2 && distEnd(s, u) > 4.6) return false;
  if (s > ENDC.p0[0] && u > BIKE[1] + 4 && distEnd(s, u) > 4.6 && u < leveeU(s)) return u < leveeU(s) - 1;
  if (u > leveeU(s) - .4) return false;
  if (fenceOn(s)) return u > FENCE_U + .3;
  return u > shoreU(s) + .9;
}

