/* =========================================================
   11. world assembly
   ========================================================= */
let cloudMat;
const world = {}, POOLMAT = {};
/* 쉬는 사람들: 잔디 위 돗자리에 눕거나 앉은 사람, 나들목 쉼터 계단에 앉은 사람 */
const REST = [];
function buildRest() {
  const mats = ['#e8573c', '#3e78b8', '#f2c14e', '#7fb2d9', '#e99aa6', '#7bb38a'].map(lin);
  const spots = []; for (let i = 0; i < 600 && spots.length < (MOBILE ? 8 : 16); i++) {
    const yeo = R() < .55, s = yeo ? RR(YO + 1080, YO + 1380) : RR(118, 300), u = yeo ? RR(STEP_U0 + STEP_W + 6, leveeU(s) - 24) : RR(shoreU(s) + 5, WALK[0] - 3);
    if (clearAt(s, u, 3) || onLane(s, u, 2) || spots.some(p => Math.hypot(p[0] - s, p[1] - u) < 9)) continue; spots.push([s, u]); }
  for (const [s, u] of spots) { const gy = groundY(s, u), r = R() * 6.3; add('flat', s, box(1.7, .025, 2.3), M(s, u, gy + .01, r), pick(mats), { jit: .03, ao: 0 }); CLEAR.push({ s0: s - 1.6, s1: s + 1.6, u0: u - 1.6, u1: u + 1.6 });
    const lie = R() < .55; REST.push({ s, u, y: gy + .05, gy, yaw: yawAt(s) + r, h: lie ? .48 : .05, lie, busy: true }); if (!lie && R() < .6) REST.push({ s: s + 1.15 * Math.cos(r), u: u - 1.15 * Math.sin(r), y: gy + .05, gy, yaw: yawAt(s) + r + .25, h: .05, busy: true }); }   // 둘이면 한 뼘 넘게 떨어져 나란히
  // 강서한강공원 빈 돗자리: 가서 눕거나 앉기
  for (let i = 0, n = 0; i < 600 && n < 7; i++) { const s = RR(122, 296), u = RR(shoreU(s) + 5, WALK[0] - 3); if (clearAt(s, u, 3) || onLane(s, u, 2) || spots.some(p => Math.hypot(p[0] - s, p[1] - u) < 8)) continue;
    spots.push([s, u]); const r = RR(-1, 1), gy = addMat(s, u, r, 2, 2.6, pick(mats)); SEATS.push({ s, u, y: gy + .05, gy, yaw: yawAt(s) + r, h: .48, lie: true }); SEATS.push({ s: s + .6 * Math.cos(r), u: u - .6 * Math.sin(r), y: gy + .05, gy, yaw: yawAt(s) + r + Math.PI / 2, h: .05 }); n++; }
}
function buildWorld() {
  buildGround(); buildPaths(); buildWater();
  buildBridges(); buildTrains(); buildFountain(); buildGangseo(); NADEUL.forEach(n => buildNadeul(n, 'mid')); buildNadeul(END_N, 'end'); buildSpawn(); buildUnderLights(); buildStations(); buildYeouido(); buildBanpo();
  buildRiprap(); buildRiverFence(); buildLeveeTop(); buildLamps(); buildCity(); buildCars(); cloudMat = buildClouds();
  buildRest(); buildTrees(); buildGrass();
  finalize('ground', matGround, { receive: true });
  finalize('flat', matFlat, { cast: true, receive: true });
  finalize('leaf', matLeaf, { cast: true, receive: true, sway: true });
  finalize('grass', matGrass, { receive: true, sway: true });
  finalize('lamp', matLamp, { receive: false });
  finalize('blamp', matBLamp, { receive: false }); finalize('vlit', matVLit, { receive: false }); finalize('neon', matNeon, { receive: false });   // 다리 조명은 멀리서도 보이게 (거리 컬링 제외)
  finalize('led', matLed, { receive: false });
  finalize('apt', matApt, { receive: true, cast: false });
  finalize('glass', matGlass, { receive: true, cast: false });
  // 가로등 빛: 땅에 판을 깔지 않고 셰이더로 모든 면을 비춤 (가까운 가로등들을 매 순간 골라 넘김)
  world.lampW = POOLS.map(([s, u, y, r, k]) => { const p = P(s, u, y); return [p.x, p.y, p.z, r * 1.15 * (.75 + .35 * (k ?? .7))]; });
  world.cBins = {};
  for (const c of [...circles, ...trunkCircles]) { const k = Math.floor(c.s / 10); (world.cBins[k] || (world.cBins[k] = [])).push(c); }
}
/* tunnel light: one warm point light that follows you through a 나들목 so the passage reads lit, never black */
const tunLamp = new THREE.PointLight(lin('#ffe6c4'), 0, 16, 1.4); scene.add(tunLamp);
/* seat glow: soft pulsing light discs on seats near you (click / tap a seat to sit) */
const glowSpr = [];
{ const m = new THREE.SpriteMaterial({ map: texGlow, color: lin('#fff2d6'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
  for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(m.clone()); sp.scale.set(.9, .9, 1); sp.visible = false; scene.add(sp); glowSpr.push(sp); } }

const npcs = [];
function buildNPCs() {
  const plan = [], A = WEST_S + 8, B = ENDC.p0[0] - 8;
  const nW = MOBILE ? 5 : 9, nJ = MOBILE ? 1 : 3, nC = MOBILE ? 4 : 7;
  for (let i = 0; i < nW; i++) { const dir = R() < .5 ? 1 : -1; plan.push({ type: 'walk', s: RR(A, B), u: dir > 0 ? RR(-.1, .9) : RR(-2.1, -1.1), dir, base: RR(1.1, 1.6) }); }
  for (let i = 0; i < nJ; i++) { const dir = R() < .5 ? 1 : -1; plan.push({ type: 'jog', s: RR(A, B), u: dir > 0 ? RR(0, .8) : RR(-2, -1.2), dir, base: RR(6.8, 7.6) }); }
  for (let i = 0; i < nC; i++) { const dir = i % 2 ? 1 : -1; plan.push({ type: 'cycle', s: RR(A, B), u: dir > 0 ? 5.3 : 2.9, dir, base: RR(6.5, 8.5) }); }
  for (const st of REST) plan.push({ type: 'sit', seat: st });
  for (const ts of [...NADEUL, END_N]) { const cand = STEP_SEATS.filter(x => !x.busy && Math.abs(x.s - ts) < 18 && Math.abs(x.u - leveeU(ts) - 2.5) < 3); for (let i = 0; i < 3 && cand.length; i++) { const st = cand.splice(Math.floor(R() * cand.length), 1)[0]; st.busy = true; plan.push({ type: 'sit', seat: st }); } }
  { const fs = FAN_SEATS.slice(); for (let i = 0; i < (MOBILE ? 8 : 18) && fs.length; i++) { const st = fs.splice(Math.floor(R() * fs.length), 1)[0]; st.busy = true; plan.push({ type: 'sit', seat: st }); } }   // 달빛광장엔 사람이 많게
  { const ss = STEP_SEATS.filter(x => !x.busy); for (let i = 0; i < (MOBILE ? 6 : 14) && ss.length; i++) { const st = ss.splice(Math.floor(R() * ss.length), 1)[0]; st.busy = true; plan.push({ type: 'sit', seat: st }); } }
  for (const st of STUDENTS) plan.push({ type: 'sit', seat: st, spec: 'uniform' });
  for (const k of KIDS) plan.push({ type: 'idle', s: k.s, u: k.u, y: k.y, spec: 'kid' });
  if (GUITAR.s) plan.push({ type: 'guitar', s: GUITAR.s, u: GUITAR.u, y: GUITAR.y });
  const free = SEATS.filter(x => !x.lie && !x.busy && Math.abs(x.s - START_N) > 40), nS = Math.min(free.length, MOBILE ? 6 : 14);
  for (let i = 0; i < nS; i++) { const k = Math.floor(R() * free.length), st = free.splice(k, 1)[0]; st.busy = true; plan.push({ type: 'sit', seat: st }); }
  plan.forEach(p => {
    const sp = randSpec(); if (p.spec === 'uniform') Object.assign(sp, { species: 'human', skin: pick(PAL.skin), top: '#f4f4f1', bottom: '#2a3350', pants: R() < .5 ? 'long' : 'short', shoe: '#2f3338', sock: '#f3eee4', hp: null });   // 교복
    if (p.spec === 'kid') Object.assign(sp, { species: 'human', skin: pick(PAL.skin), pants: 'short' });
    if (p.type === 'guitar') Object.assign(sp, { species: 'human', top: '#3a2f33', bottom: '#2f3c56', pants: 'long', hp: null });
    const av = makeAvatar(sp); scene.add(av.root); if (MOBILE) av.rig.outline.visible = false; if (p.spec === 'kid') av.root.scale.setScalar(.78);
    if (p.type === 'guitar') { const g = guitarMesh(); av.rig.B.chest.add(g); const stool = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries([vcol(cyl(.22, .22, .06, 12).translate(0, .46, 0), lin('#2f3338')), vcol(cyl(.03, .03, .46, 5), lin('#9aa1a7')), vcol(box(.5, .38, .3).translate(.6, 0, .15), lin('#25272a'))]), propMat); av.root.add(stool); }
    const n = Object.assign({ av, speed: 0, mode: p.type === 'cycle' ? 'bike' : 'walk', A, B }, p); n.lane = p.u; npcs.push(n);
  });
}
function guitarMesh() {   // 통기타: 몸통 · 울림구멍 · 넥 · 헤드
  const parts = [vcol(new THREE.CylinderGeometry(.17, .17, .09, 14).rotateX(Math.PI / 2).translate(0, -.08, 0), lin('#c98a4a')), vcol(new THREE.CylinderGeometry(.13, .13, .09, 14).rotateX(Math.PI / 2).translate(0, .12, 0), lin('#c98a4a')),
    vcol(new THREE.CylinderGeometry(.045, .045, .01, 10).rotateX(Math.PI / 2).translate(0, .04, .05), lin('#2a1d14')), vcol(box(.05, .5, .03).translate(0, .2, .02), lin('#5a3a26')), vcol(box(.07, .12, .03).translate(0, .7, .02), lin('#3a2a1e'))];
  const g = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(parts), propMat); g.position.set(.02, .02, .17); g.rotation.set(0, 0, 1.15); return g;
}
function updateNPCs(dt, t) {
  const far = MOBILE ? 95 : 170;
  for (const n of npcs) {
    { const ps = n.seat ? n.seat.s : n.s, pu = n.seat ? n.seat.u : n.u, vis = Math.abs(ps - S.s) < far && Math.abs(pu - S.u) < far; n.av.root.visible = vis; if (!vis && n.type !== 'walk' && n.type !== 'jog' && n.type !== 'cycle') continue; }
    if (n.type === 'idle') { P(n.s, n.u, n.y, n.av.root.position); n.av.root.rotation.y = n.h ?? (n.h = R() * 6.3); n.s += Math.sin(t * .3 + n.av.seed) * dt * .3; animAv(n.av, { speed: 0, mode: 'walk' }, dt, t); continue; }
    if (n.type === 'guitar') { P(n.s, n.u, n.y, n.av.root.position); n.av.root.rotation.y = headingToward(n.s, n.u, n.s, n.u - 10); animAv(n.av, { speed: 0, mode: 'walk', sit: true, sitH: .52, guitar: true }, dt, t); continue; }
    if (n.type === 'sit') { const st = n.seat; P(st.s, st.u, st.lie ? st.y : st.y - st.h, n.av.root.position); n.av.root.rotation.y = st.yaw; animAv(n.av, { speed: 0, mode: 'walk', sit: true, lie: !!st.lie, sitH: st.h }, dt, t); continue; }
    n.speed = n.base; n.s += n.dir * n.speed * dt;
    if (n.s > n.B || n.s < n.A) { n.s = clamp(n.s, n.A, n.B); n.dir = n.s >= n.B ? -1 : 1;   // 돌아설 때 우측 통행 차선으로
      n.lane = n.type === 'cycle' ? (n.dir > 0 ? 5.3 : 2.9) : n.dir > 0 ? RR(-.1, .9) : RR(-2.1, -1.1); }
    const dS = n.s - S.s, dU = n.u - S.u;
    if (Math.abs(dS) < 2.2 && Math.abs(dU) < 1.2 && n.type !== 'cycle') n.u += Math.sign(dU || 1) * dt * 1.6; else n.u += (n.lane - n.u) * Math.min(1, dt * .5);
    const tg = tangent(n.s); n.heading = Math.atan2(tg[0] * n.dir, tg[1] * n.dir);
    P(n.s, n.u, walkY(n.s, n.u), n.av.root.position); n.av.root.rotation.y = n.heading;
    animAv(n.av, { speed: n.speed, mode: n.mode }, dt, t);
  }
}

const SPECIES = ['human', 'cat', 'dog'];
/* first spawn: city side of the east 나들목, facing the passage that leads to the river */
const S = { freeLook: false, moveYaw: 0, s: START_N + .3, u: SPAWN.u0 + 9, y: TUN.cityY, vy: 0, air: false, heading: 0, speed: 0, mode: 'walk', species: 'human', hp: true, stationLock: -1, mute: false, sit: null, hOff: 0 };
const headingToward = (s, u, s2, u2) => { const a = P(s, u, 0), b = P(s2, u2, 0); return Math.atan2(b.x - a.x, b.z - a.z); };
S.heading = headingToward(S.s, S.u, S.s, S.u - 5);
/* 회색 후드티 · 청바지 · 검은 운동화 · 헤드셋 */
const playerSpec = { species: 'human', skin: '#f6cfae', hair: '#4a3328', hairStyle: 'short', top: '#8e9196', bottom: '#3f5c84', pants: 'long', sleeves: 'long', shoe: '#232528', sock: '#232528', shoeLine: '#3b3e43', hp: '#26282c', ear: '#a87a55', bike: '#f3f4f1', hood: true };
let me;
function rebuildPlayer() {
  const sp = Object.assign({}, playerSpec, { species: S.species, hp: S.hp ? playerSpec.hp : null });
  if (S.species === 'cat') sp.skin = '#f2e6d6'; if (S.species === 'dog') sp.skin = '#e9c79a';
  const old = me; me = makeAvatar(sp); scene.add(me.root);
  if (old) { me.root.position.copy(old.root.position); scene.remove(old.root); disposeAvatar(old); }
}
const MODES = { walk: { max: 4.9, run: 9.4, acc: 15, dec: 19, turn: 11 }, skate: { max: 10, acc: 4.4, dec: 1.4, turn: 4.8 }, bike: { max: 13.2, acc: 6.2, dec: 3.1, turn: 2.6 } };
const keys = {}; const stick = { x: 0, y: 0, rx: 0, ry: 0, on: false };
function collide(s, u) {
  const k = Math.floor(s / 10);
  for (let b = k - 1; b <= k + 1; b++) for (const c of world.cBins[b] || []) {
    const ds = s - c.s, du = u - c.u, d = Math.hypot(ds, du), rr = c.r + .28;
    if (d < rr && d > 1e-4) { s = c.s + ds / d * rr; u = c.u + du / d * rr; }
  }
  for (const r of SOLIDS) {
    if (rectDist(s, u, r) < .3) { const cs = (r.s0 + r.s1) / 2, cu = (r.u0 + r.u1) / 2, hs = (r.s1 - r.s0) / 2 + .3, hu = (r.u1 - r.u0) / 2 + .3; const px = (s - cs) / hs, pu = (u - cu) / hu; if (Math.abs(px) > Math.abs(pu)) s = cs + Math.sign(px) * hs; else u = cu + Math.sign(pu) * hu; }
  }
  return [s, u];
}
/* sit / lie */
function sitOn(st) { if (S.mode === 'bike') setMode('walk'); S.sit = st; S.speed = 0; S.air = false; S.s = st.s; S.u = st.u; S.heading = st.yaw; }
function standUp() {
  const st = S.sit; S.sit = null; if (!st) return;
  const vx = Math.sin(st.yaw), vz = Math.cos(st.yaw), t = tangent(st.s);
  for (const d of [.85, 1.2, -.85, 1.6]) { const ns = st.s + (vx * t[0] + vz * t[1]) * d, nu = st.u + (-vx * t[1] + vz * t[0]) * d; if (walkable(ns, nu)) { S.s = ns; S.u = nu; break; } }
  S.y = walkY(S.s, S.u);
}
function updatePlayer(dt) {
  const cfg = MODES[S.mode];
  let ix = 0, iz = 0;
  if (demoAuto()) for (const k in keys) keys[k] = false;
  if (DEMO) {   // 전시용: WASD = 움직이기, 방향키 = 시야
    if (keys.KeyW) iz += 1; if (keys.KeyS) iz -= 1; if (keys.KeyA) ix -= 1; if (keys.KeyD) ix += 1;
    const ly = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0), lp = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
    if (ly || lp) { camYaw += ly * 1.7 * dt; camPitch = clamp(camPitch - lp * .9 * dt, FP ? -.7 : .02, 1.1); lastDrag = clock.elapsedTime; }
  } else { if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; }
  { const k = 1 - Math.exp(-14 * dt); const l = Math.hypot(stick.rx, stick.ry), dz = .16, g = l < dz ? 0 : (l - dz) / (1 - dz) / (l || 1);
    stick.x = dmp(stick.x, stick.rx * g, k); stick.y = dmp(stick.y, stick.ry * g, k); }
  if (stick.on || Math.hypot(stick.x, stick.y) > .02) { ix += stick.x; iz -= stick.y; }
  let mag = Math.min(1, Math.hypot(ix, iz)), tgt = false;
  if (mag > .05) S.target = null;
  if (S.sit && Math.hypot(stick.x, stick.y) > .3) standUp();
  if (S.sit) {
    if (mag > .3) standUp();
    else { const st = S.sit; P(st.s, st.u, st.lie ? st.y : st.y - st.h, me.root.position); me.root.rotation.y = st.yaw; playerU.value.copy(me.root.position); S.y = st.y; return; }
  }
  // 터치 조이스틱 (한 손): 위로 밀면 앞으로, 좌우로 밀면 몸과 시선이 같이 돌아감 (걸으면서 둘러보기, 제자리에서 좌우만 밀면 둘러보기). 아래로 당기면 뒤돌아 걷기
  if ((stick.on || Math.hypot(stick.x, stick.y) > .02) && !S.sit && (stick.y < .3 || S.mode === 'bike')) {
    const fwd = clamp(-stick.y, 0, 1), turn = clamp(stick.x, -1, 1), lim = S.mode === 'bike' ? 1.15 : 2.2;
    S.heading = wrapA(S.heading - turn * Math.pow(Math.abs(turn), .5) * lim * dt * (S.air ? .5 : 1));   // 살짝 밀면 살짝, 끝까지 밀면 확실히
    const back = S.mode === 'bike' ? clamp((stick.y - .25) / .75, 0, 1) : 0, runT = S.mode === 'walk' && Math.hypot(stick.x, stick.y) > .96 && fwd > .75, dz0 = S.mode === 'bike' ? .12 : .12, target = back > .3 ? -3 * back : fwd < dz0 ? 0 : (runT ? cfg.run : cfg.max) * Math.min(1, (fwd - dz0) / .7);
    if (S.speed < target) S.speed = Math.min(target, S.speed + cfg.acc * dt); else S.speed = Math.max(target, S.speed - cfg.dec * 2 * dt);
    if (![...ptrs.values()].some(p => !p.stick && !p.cand)) { const since = clock.elapsedTime - lastDrag; camYaw = wrapA(camYaw + wrapA(S.heading - camYaw) * Math.min(1, (since < 2.5 ? .35 : since < 4 ? 1.2 : 3.5) * dt)); }   // 다른 손가락으로 둘러본 뒤엔 천천히 돌아옴
    S.target = null; ix = iz = 0; mag = 0; S.tank = true;
  } else S.tank = false;
  // 둘러보기: 걸으면서 시점을 끌어 돌려도 가던 방향은 그대로 (놓으면 카메라가 다시 뒤로 붙음)
  const dragging = [...ptrs.values()].some(p => !p.stick);
  if (dragging && mag > .05) S.freeLook = true; else if (S.freeLook && (mag <= .05 || Math.abs(wrapA(camYaw - S.moveYaw)) < .12)) S.freeLook = false;
  if (!S.freeLook) S.moveYaw = camYaw;
  const fx = Math.sin(S.moveYaw), fz = Math.cos(S.moveYaw), rx = -fz, rz = fx;
  const dx = fx * iz + rx * ix, dz = fz * iz + rz * ix;
  let run = S.mode === 'walk' && (keys.ShiftLeft || keys.ShiftRight || (stick.on && mag > .97));
  if (mag <= .05 && S.target) { const d = Math.hypot(S.target.s - S.s, S.target.u - S.u); if (d < .6 || S.target.stuck > .7) S.target = null; else { tgt = true; mag = Math.min(1, d / 1.5); run = S.mode === 'walk' && S.target.run; } }
  if (mag > .05 && !S.tank) {
    const want = tgt ? headingToward(S.s, S.u, S.target.s, S.target.u) : Math.atan2(dx, dz), diff = wrapA(want - S.heading);
    const tr = cfg.turn * dt * (S.mode === 'bike' ? (.55 + .45 * clamp(1 - S.speed / cfg.max, 0, 1)) : 1) * (S.air ? .4 : 1);
    S.heading = wrapA(S.heading + clamp(diff, -tr, tr));
    let target = (run ? cfg.run : cfg.max) * mag; if (S.mode !== 'walk' && Math.cos(diff) < -.2) target = 0;
    if (S.speed < target) S.speed = Math.min(target, S.speed + cfg.acc * dt * (run ? 1.25 : 1)); else S.speed = Math.max(target, S.speed - cfg.dec * 3 * dt);
  } else if (!S.air && !S.tank) S.speed = S.speed < 0 ? Math.min(0, S.speed + cfg.dec * 2 * dt) : Math.max(0, S.speed - cfg.dec * dt);
  if (Math.abs(S.speed) > 1e-3) {
    const vx = Math.sin(S.heading) * S.speed, vz = Math.cos(S.heading) * S.speed, t = tangent(S.s);
    let ns = S.s + (vx * t[0] + vz * t[1]) * dt, nu = S.u + (-vx * t[1] + vz * t[0]) * dt;
    [ns, nu] = collide(ns, nu);
    if (!walkable(ns, nu) || walkY(ns, nu) - S.y > .62) { if (walkable(S.s, nu) && walkY(S.s, nu) - S.y < .62) ns = S.s; else if (walkable(ns, S.u) && walkY(ns, S.u) - S.y < .62) nu = S.u; else { ns = S.s; nu = S.u; } }
    const moved = Math.hypot(ns - S.s, nu - S.u); if (S.target) S.target.stuck = moved < S.speed * dt * .3 ? S.target.stuck + dt : 0; if (S.mode !== "walk" && moved < Math.abs(S.speed) * dt * .5) S.speed *= Math.max(0, 1 - 4 * dt);
    S.s = ns; S.u = nu;
  }
  const gy = walkY(S.s, S.u);
  if (S.air) { S.vy -= 19 * dt; S.y += S.vy * dt; if (S.y <= gy) { S.y = gy; S.air = false; S.vy = 0; } }
  else if (S.y - gy > .7) { S.air = true; S.vy = 0; }
  else S.y = dmp(S.y, gy, 1 - Math.exp(-25 * dt));
  if (!TP.on && tunnelAt(S.s, S.u) === END_N && S.u > leveeU(END_N) + TUN.len * .42) startTP();   // 반포 옆 나들목: 들어가다 보면 처음 자리로
  P(S.s, S.u, S.y, me.root.position); me.root.rotation.y = S.heading;
  playerU.value.copy(me.root.position);
}
/* teleport back to the first spawn (fade to black and back) */
const fadeEl = document.getElementById('fade'), TP = { on: false, t: 0, moved: false };
function startTP() { TP.on = true; TP.t0 = performance.now(); TP.moved = false; fadeEl.classList.add('on'); }
function spawnPlace() { S.s = START_N + .3; S.u = SPAWN.u0 + 9; S.y = TUN.cityY; S.speed = 0; S.sit = null; S.air = false; if (S.mode === 'bike') setMode('walk'); S.heading = headingToward(S.s, S.u, S.s, S.u - 5); camYaw = S.heading; camPitch = .26; S.snap = true; }
function updateTP(dt) { if (!TP.on) return; TP.t = (performance.now() - TP.t0) / 1000; if (TP.t > .9 && !TP.moved) { spawnPlace(); TP.moved = true; } if (TP.t > 1.3) fadeEl.classList.remove('on'); if (TP.t > 2.4) TP.on = false; }
function jump() { if (S.sit) { standUp(); return; } if (S.air) return; S.air = true; S.vy = S.mode === 'bike' ? 4.2 : 6.0; }
function setMode(m) { if (S.mode === m) return; S.mode = m; S.speed = Math.min(S.speed, MODES[m].max); if (m === 'bike') bell(); }
/* seats you can sit on: the nearest ones glow softly; clicking near one sits you there */
const _sp = V3();
function seatsNear(r) { const o = []; for (const st of SEATS) { if (st.busy) continue; const d = Math.hypot(st.s - S.s, st.u - S.u); if (d < r) o.push([d, st]); } return o.sort((a, b) => a[0] - b[0]); }
function pickSeat(cx_, cy_) {
  let best = null, bd = 56 * Q.dpr / Q.dpr;
  for (const [d, st] of seatsNear(16)) { P(st.s, st.u, st.y + .25, _sp); const v = _sp.clone().project(camera); if (v.z > 1) continue; const px = (v.x * .5 + .5) * innerWidth, py = (-v.y * .5 + .5) * innerHeight, dd = Math.hypot(px - cx_, py - cy_); if (dd < bd) { bd = dd; best = st; } }
  if (best) sitOn(best);
  return !!best;
}
function updateGlow(t) {
  const near = S.sit ? [] : seatsNear(7);
  glowSpr.forEach((sp, i) => {
    const e = near[i]; if (!e) { sp.visible = false; return; }
    const [d, st] = e; P(st.s, st.u, st.y + .08, sp.position); sp.visible = true;
    const k = (1 - d / 7) * (.55 + .45 * Math.sin(t * 2.2 + i * 1.3)); sp.material.opacity = .22 * k + .04; sp.scale.setScalar(st.lie ? 1.6 : .85);
  });
}

