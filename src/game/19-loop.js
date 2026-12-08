/* =========================================================
   17. loop
   ========================================================= */
const clock = new THREE.Clock();
const PERF = { n: 0, acc: 0, k: 0, dpr: Q.dpr };
if (MOBILE) { renderer.shadowMap.autoUpdate = false; bloom.enabled = false; finalPass.uniforms.blur.value = 0; camera.far = 6000; camera.updateProjectionMatrix(); }   // 폰: 해상도는 선명하게, 대신 멀리는 안개로 흐리게
let W = 1, H = 1;
function resize() {
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); composer.setSize(W, H); const DP = PERF.dpr;
  bloom.setSize(Math.round(W * DP * Q.bloom), Math.round(H * DP * Q.bloom));
  camera.aspect = W / H; CAMB.fov = W < H ? 66 : 54; camera.fov = CAMB.fov; camera.updateProjectionMatrix();
  finalPass.uniforms.res.value.set(W * DP, H * DP);
  if (water) { const RS = MOBILE ? .28 : .5; water.getRenderTarget().setSize(Math.round(W * DP * RS), Math.round(H * DP * RS)); }
}
addEventListener('resize', resize);
const _pv = V3();
function frame() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  timeU.value = t; finalPass.uniforms.time.value = t;
  windU.value = .8 + .4 * Math.sin(t * .23) * Math.sin(t * .11 + 1);
  intro = Math.min(1, intro + dt / 5);
  updatePlayer(dt);
  animAv(me, { hold: !!ITEM.kind, two: !!ITEM.two, eat: ITEM.eating, speed: S.sit ? 0 : S.speed, mode: S.mode, sit: !!S.sit, lie: !!(S.sit && S.sit.lie), sitH: S.sit ? S.sit.h : 0, air: S.air ? Math.max(0, S.y - walkY(S.s, S.u)) : 0 }, dt, t);
  updateNPCs(dt, t); updateCamera(dt, t); stepTod(dt, t); updateCars(dt); updateTrains(dt);
  { const near = Math.abs(S.s - BRIDGE_S.banpo) < (MOBILE ? 520 : 750); for (const o of FOUNT_MESH) o.visible = near; }
  POOLMATS.forEach((m, i) => { m.map.offset.x = t * (.012 + i * .002); m.map.offset.y = t * .007; });
  FOUNTAIN_JETS.forEach(j => { const d = j.userData; if (d.arc) { j.material.opacity = .62; return; } if (d.h) j.scale.set(1, d.h * (.82 + .18 * Math.sin(t * 2.1 + d.ph)), 1); });
  if (FOUNTAIN.pts) { const a = FOUNTAIN.pts.geometry.attributes.position, c = FOUNTAIN.c, base = FOUNTAIN.y + 1.7; FOUNTAIN.drops.forEach((d, i) => { d.t += dt; if (d.t > d.T) { d.t = 0; d.vx = RR(-1.6, 1.6); d.vz = RR(-1.6, 1.6); } const tt = d.t; a.setXYZ(i, c.x + d.vx * tt, Math.max(FOUNTAIN.y + .4, base + d.vy * tt - 4.9 * tt * tt), c.z + d.vz * tt); }); a.needsUpdate = true; }
  const pp = me.root.position;
  sun.position.copy(pp).addScaledVector(LD, 200); sun.target.position.copy(pp); sun.target.updateMatrixWorld();
  { let ts = null; for (const n of ALL_TUN) if (Math.abs(S.s - n) < 6 && S.u > leveeU(n) - 3 && S.u < leveeU(n) + TUN.len + 2) ts = n;
    const tgt = ts !== null ? 1.5 : 0; tunLamp.intensity = dmp(tunLamp.intensity, tgt, 1 - Math.exp(-4 * dt)); if (ts !== null) { const uu = clamp(S.u, leveeU(ts) + 5, leveeU(ts) + TUN.len - .5); P(ts, uu, tunFloor(ts, uu) + TUN.h - .6, tunLamp.position); } }
  _pv.copy(pp).y += 1; _pv.project(camera); finalPass.uniforms.focusY.value = clamp(_pv.y * .5 + .5, .2, .8);
  updateAudio(t, dt);
  if (PERF.n % 6 === 3 && world.lampW) { const cp = camTarget, U = LAMPU.uL.value, best = [];   // 가까운 가로등만 골라 셰이더로 (멀어지는 것은 서서히 줄여서 깜빡임 없게)
    for (const L of world.lampW) { const d = (L[0] - cp.x) ** 2 + (L[2] - cp.z) ** 2; if (best.length < NLAMP + 2 || d < best[best.length - 1][0]) { best.push([d, L]); best.sort((a, b) => a[0] - b[0]); if (best.length > NLAMP + 2) best.pop(); } }
    const dc = Math.sqrt(best[Math.min(best.length - 1, NLAMP - 1)][0]) + 1;
    for (let i = 0; i < NLAMP; i++) { const e = best[i]; if (!e) { U[i].set(0, -1e5, 0, 1); continue; } const f = 1 - smooth(dc * .72, dc, Math.sqrt(e[0])); U[i].set(e[1][0], e[1][1], e[1][2], Math.max(.01, e[1][3] * f)); } }
  PERF.n++; if (PERF.n % 6 === 0) { const cp = camera.position; for (const c of CULL) c.m.visible = c.m.position.distanceTo(cp) < 0 || cp.distanceTo(c.c) - c.r < c.far; }
  if (MOBILE) renderer.shadowMap.needsUpdate = PERF.n % 3 === 0;
  PERF.acc += dt; PERF.k++; if (PERF.acc > 2) { const avg = PERF.acc / PERF.k; PERF.acc = 0; PERF.k = 0;   // 프레임이 느리면 해상도를 조금씩 낮추고, 여유가 있으면 다시 올림
    const nd = avg > 1 / 38 ? Math.max(MOBILE ? 1.1 : .75, PERF.dpr - .1) : avg < 1 / 55 ? Math.min(Q.dpr, PERF.dpr + .05) : PERF.dpr; if (Math.abs(nd - PERF.dpr) > .01) { PERF.dpr = nd; renderer.setPixelRatio(nd); composer.setPixelRatio(nd); resize(); } } updateHold(); updateAction(dt); updateTP(dt); tapRing.material.opacity = Math.max(0, tapRing.material.opacity - dt * .7); tapRing.scale.setScalar(1 + (.45 - tapRing.material.opacity) * .8);
  composer.render();
  requestAnimationFrame(frame);
}

