/* =========================================================
   13. camera: opening shot from the front, then behind the shoulder; stays inside the 나들목 passage
   ========================================================= */
const CAMB = { k: 0, fov: 50 }, _fp = V3(), HANDLE = {};
let FP = false;   // 끝까지 확대하면 1인칭
const setDist = d => { camDist = clamp(d, .5, 14); FP = camDist < 2.1; if (FP) camDist = 1.6; };   // 머리 가까이까지 확대하면 1인칭
/* 카메라가 뚫고 들어가면 안 되는 것: 건물 · 매점 (SOLIDS), 교각 · 기둥 · 나무 줄기, 나무 잎 덩어리 */
function camHit(s, u, y) {
  for (const r of SOLIDS) { if (S.s > r.s0 - .6 && S.s < r.s1 + .6 && S.u > r.u0 - .6 && S.u < r.u1 + .6) continue;   // 내가 앉거나 누운 평상 · 단 자체는 무시 (안 그러면 카메라가 몸에 붙어 확대 · 축소가 안 됨)
    if (s > r.s0 - .35 && s < r.s1 + .35 && u > r.u0 - .35 && u < r.u1 + .35 && y < groundY(s, u) + 4.4) return true; }
  const k = Math.floor(s / 10);
  for (let b = k - 1; b <= k + 1; b++) for (const c of world.cBins[b] || []) { const d = Math.hypot(s - c.s, u - c.u); if (!c.tree && Math.hypot(S.s - c.s, S.u - c.u) < c.r + 1.2) continue;   // 내가 앉은 의자 · 기댄 기둥은 무시
    if (c.tree) { if (d < c.cr && y > c.gy + c.h * .55 && y < c.gy + c.h + c.cr * 1.4) return true; if (d < c.r + .25 && y < c.gy + c.h) return true; }
    else if (c.r >= .15 && d < c.r + .3) return true; }
  return false;
}
let camYaw = S.heading, camPitch = .27, camDist = 6.3, lastDrag = -9, intro = 0;
const camTarget = V3();
function updateCamera(dt, t) {
  const lateral = stick.on ? Math.abs(stick.x) : ((keys.KeyA || keys.KeyD || (!DEMO && (keys.ArrowLeft || keys.ArrowRight))) && !(keys.KeyW || (!DEMO && keys.ArrowUp)) ? 1 : 0);
  if (S.speed > .4 && t - lastDrag > (S.freeLook ? .4 : MOBILE ? .9 : 1.4) && lateral < .35) { const rate = (S.freeLook ? 2.6 : S.mode === 'bike' ? 1.6 : MOBILE ? 1.5 : .9) * (1 - lateral * 2); camYaw = wrapA(camYaw + wrapA(S.heading - camYaw) * Math.min(1, rate * dt)); }
  if (S.sit && S.sit.lie && (camDist < 3.8 || FP)) { camDist = 3.8; FP = false; }   // 누웠을 때 카메라가 배 위까지 붙으면 원근 때문에 배가 늘어나 보임
  camTarget.copy(me.root.position); camTarget.y += S.sit && S.sit.lie ? .5 : S.mode === 'bike' ? 1.65 : 1.3;
  const k = smooth(0, 1, intro), ts = tunnelAt(S.s, S.u);
  CAMB.k = dmp(CAMB.k, S.mode === 'bike' ? 1 : 0, 1 - Math.exp(-2.2 * dt));   // 자전거: 시야를 넓게 (부드럽게 바뀜)
  let dist = lerp(7.5, camDist * (1 + .25 * CAMB.k), k), pitch = lerp(.1, camPitch + .07 * CAMB.k, k); const yaw = camYaw + lerp(Math.PI * .92, 0, k);
  if (ts !== null) { dist = Math.min(dist, 3.4); pitch = Math.min(pitch, .22); }
  const want = V3(camTarget.x - Math.sin(yaw) * dist * Math.cos(pitch), camTarget.y + dist * Math.sin(pitch), camTarget.z - Math.cos(yaw) * dist * Math.cos(pitch));
  const tg = tangent(S.s), rel = want.clone().sub(camTarget); let cs = S.s + rel.x * tg[0] + rel.z * tg[1], cu = S.u - rel.x * tg[1] + rel.z * tg[0];
  if (ts !== null) {   // inside the passage: keep the camera between the walls and under the ceiling
    cs = clamp(cs, ts - TUN.w + .4, ts + TUN.w - .4); const fy = tunFloor(ts, cu); P(cs, cu, clamp(want.y, fy + .5, fy + TUN.h - .4), want);
  } else {   // 벽 · 둑 · 땅을 뚫지 않게: 캐릭터에서 카메라 쪽으로 가며 처음 막히는 곳 앞에 멈춤
    let k1 = 1; const ex = want.x - camTarget.x, ey = want.y - camTarget.y, ez = want.z - camTarget.z;
    for (let i = 1; i <= 12; i++) { const f = i / 12, ps = S.s + (ex * tg[0] + ez * tg[1]) * f, pu = S.u + (-ex * tg[1] + ez * tg[0]) * f; const tt = tunnelAt(ps, pu), py = camTarget.y + ey * f; if (tt !== null) { if (py > tunFloor(tt, pu) + TUN.h - .3 && pu > leveeU(tt) + 4.5) { k1 = (i - 1.5) / 12; break; } continue; } if (py < groundY(ps, Math.max(pu, -30)) + .35 || camHit(ps, pu, py)) { k1 = (i - 1.5) / 12; break; } }
    if (k1 < 1) { k1 = Math.max(k1, .12); want.set(camTarget.x + ex * k1, camTarget.y + ey * k1, camTarget.z + ez * k1); cs = S.s + (ex * tg[0] + ez * tg[1]) * k1; cu = S.u + (-ex * tg[1] + ez * tg[0]) * k1; }
    want.y = Math.max(want.y, walkY(cs, Math.max(cu, -30)) + .45, WATER_Y + .5);
  }
  if (S.snap || t - lastDrag < .2 || FP) { camera.position.copy(want); S.snap = false; } else if (intro < 1 && intro > 0) camera.position.lerp(want, 1 - Math.exp(-6 * dt)); else camera.position.lerp(want, intro >= 1 ? 1 - Math.exp(-10 * dt) : 1);
  camera.lookAt(camTarget);
  if (FP) { const e = me.rig.B.head.getWorldPosition(_fp); e.y += NC.eyeUp; camera.position.copy(e); camera.lookAt(e.x + Math.sin(camYaw) * Math.cos(camPitch - .26), e.y - Math.sin(camPitch - .26), e.z + Math.cos(camYaw) * Math.cos(camPitch - .26)); }   // 1인칭
  me.root.visible = !FP;
  if (!HANDLE.g) { const g = new THREE.Group(), dk = lin('#2c3238'), parts = [vcol(tube(V3(-.32, 0, 0), V3(.32, 0, 0), .018, 8), dk), vcol(tube(V3(0, 0, 0), V3(0, -.22, .08), .02, 6), dk), vcol(tube(V3(-.32, 0, 0), V3(-.42, -.02, .03), .022, 8), lin('#1a1d20')), vcol(tube(V3(.32, 0, 0), V3(.42, -.02, .03), .022, 8), lin('#1a1d20'))];
    for (const [w, h, d, x, y, z] of [[.36, .01, .28, 0, -.19, -.22], [.36, .2, .012, 0, -.19, -.36], [.36, .2, .012, 0, -.19, -.08], [.012, .2, .28, -.18, -.19, -.22], [.012, .2, .28, .18, -.19, -.22]]) { const bx = box(w, h, d); bx.translate(x, y, z); parts.push(vcol(bx, lin('#d9d6cf'))); }
    HANDLE.g = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(parts), propMat); HANDLE.g.position.set(0, -.25, -.58); camera.add(HANDLE.g); scene.add(camera); }   // 1인칭 자전거: 앞에 핸들 · 바구니
  HANDLE.g.visible = FP && S.mode === 'bike'; if (HANDLE.g.visible) HANDLE.g.rotation.set(-.08, -stick.x * .22, 0);
  { const f = CAMB.fov + 4 * CAMB.k; if (Math.abs(camera.fov - f) > .05) { camera.fov = f; camera.updateProjectionMatrix(); } }   // 자전거: 시야 조금만 넓게
}

