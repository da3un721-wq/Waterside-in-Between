/* =========================================================
   5. vegetation (물길 산책 방식: 블롭 나무 · 덤불 · 잎 다발 잔디 · 갈대) — all green, placed irregularly
   ========================================================= */
const LEAF = {
  green: ['#5e8f3a', '#6fa047', '#7fae4f', '#4f7d36', '#8db85a', '#6b9b3f'].map(lin),
  deep: ['#4a7a35', '#557f3e', '#3f6b34', '#5a8840'].map(lin),
  willow: ['#8db35a', '#9cc06a', '#7fa94e'].map(lin)
};
const TRUNK = lin('#6b5141'), TRUNK2 = lin('#7b5f4a');
const trunkCircles = [];
function addTree(s, u, kind, scale, gyO) {
  scale = scale || 1;
  const gy = gyO !== undefined ? gyO : groundY(s, u);
  const yaw = R() * 6.28;
  const h = (kind === 'tall' ? 6.2 : 4.0) * scale * RR(.9, 1.15);
  const pal = kind === 'willow' ? LEAF.willow : kind === 'deep' ? LEAF.deep : LEAF.green;
  const tm = M(s, u, gy, yaw); add('flat', s, cyl(.3 * scale, .17 * scale, h, 6), tm, R() < .5 ? TRUNK : TRUNK2, { jit: .1, ao: 0 });
  trunkCircles.push({ s, u, r: .45 * scale, tree: true, gy, h, cr: (kind === 'tall' ? 1.6 : 2.5) * scale });
  const n = kind === 'tall' ? 6 : 8;
  const base = pal[Math.floor(R() * pal.length)];
  for (let i = 0; i < n; i++) {
    let ox, oy, oz, sz;
    if (kind === 'tall') { const a = i * 2.4; const rr = (1 - i / n) * 1.0 * scale; ox = Math.cos(a) * rr; oz = Math.sin(a) * rr; oy = h * .45 + i * .75 * scale; sz = (1.5 - i * .14) * scale; }
    else if (i === 0) { ox = 0; oz = 0; oy = h + .9 * scale; sz = 1.7 * scale; }
    else { const a = i * 2.2 + R(); const rr = RR(1.1, 1.8) * scale; ox = Math.cos(a) * rr; oz = Math.sin(a) * rr; oy = h + RR(-.5, .9) * scale - (kind === 'willow' ? .8 * scale : 0); sz = RR(1.05, 1.5) * scale; }
    const lp = V3(ox, oy, oz).applyAxisAngle(Y, yaw);
    if (kind !== 'tall' && i > 0) { const t = tubeM(V3(0, h * .7, 0), lp.clone().multiplyScalar(.75)); add('flat', s, new THREE.CylinderGeometry(.07 * scale, .12 * scale, t.len, 5), tm.clone().multiply(t.m), TRUNK, { jit: .08, ao: 0 }); }
    const col = base.clone().lerp(pal[Math.floor(R() * pal.length)], .35);
    const sy = kind === 'willow' ? 1.25 : .86;
    const bm = tm.clone().multiply(new THREE.Matrix4().compose(lp, new THREE.Quaternion().setFromEuler(new THREE.Euler(R(), R() * 6, R())), V3(sz, sz * sy, sz)));
    add('leaf', s, blob(Math.floor(R() * 7), 1), bm, col, { jit: .09, ao: .5, sway: .1 * scale, swayBase: gy + h * .5, swayH: 4 * scale, aoBase: gy + h * .6, aoH: 2.4 * scale, aoAmt: .4 });
  }
  /* willow: soft drooping curtains (물길 산책 버들처럼) */
  if (false) for (let i = 0; i < 14; i++) {   // 버들 늘어진 천 모양은 뺌
    const a = i / 14 * 6.28 + R() * .3, rr = RR(1.2, 2.1) * scale, top = V3(Math.cos(a) * rr, h + RR(.2, .9) * scale, Math.sin(a) * rr).applyAxisAngle(Y, yaw);
    const len = RR(1.8, 3.2) * scale, w = RR(.35, .6) * scale, g = new THREE.PlaneGeometry(w, len, 1, 3); g.translate(0, -len / 2, 0);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = -p.getY(k) / len; p.setZ(k, t * t * .5 * scale); }
    g.applyMatrix4(new THREE.Matrix4().compose(top, new THREE.Quaternion().setFromAxisAngle(Y, -a + yaw + Math.PI / 2), ONE));
    add('leaf', s, g, tm, pick(LEAF.willow).clone().multiplyScalar(RR(.88, 1.05)), { jit: .06, ao: .2, sway: .22 * scale, swayBase: gy + h - 1.5 * scale, swayH: 3 * scale });
  }
}
function addBush(s, u, scale, pal, gyO) {
  const gy = gyO !== undefined ? gyO : groundY(s, u); const base = pick(pal || LEAF.green);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.8 + R(), rr = i ? RR(.4, .8) * scale : 0, sz = RR(.55, .85) * scale;
    add('leaf', s, blob(Math.floor(R() * 7), 1), M(s, u, gy, 0).multiply(new THREE.Matrix4().compose(V3(Math.cos(a) * rr, sz * .55, Math.sin(a) * rr), new THREE.Quaternion(), V3(sz, sz * .8, sz))), base.clone().multiplyScalar(RR(.9, 1.08)), { jit: .08, ao: .45, sway: .04, swayBase: gy, swayH: 1 });
  }
}
function addFlowers(s, u, n) {
  const cols = ['#ffffff', '#f7e27a', '#f4bfd0', '#c9a3e9', '#f2a07a'].map(lin), gy = groundY(s, u);
  for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 1.3; add('flat', s, new THREE.IcosahedronGeometry(RR(.05, .09), 0), M(s + Math.cos(a) * r, u + Math.sin(a) * r, gy + RR(.18, .42)), pick(cols), { jit: .05, ao: 0 }); }
}
/* where plants may grow on the bank */
const PATH_PAD = 1.0;
const POOLS = [];   // 밤에 땅에 퍼지는 불빛 웅덩이 [s, u, y, 반경]
function plantOK(s, u, pad) {
  if (s < -200 || s > L + 300) return false;
  const sh = shoreU(s), uL = leveeU(s);
  if (u < sh + .6 || u > uL - .3) return false;
  if (onLane(s, u, pad ?? PATH_PAD)) return false;
  if (YB(s) > .3 && u < STEP_U0 + STEP_W + 1.5) return false;   // 여의도 · 반포 강변은 정돈 (계단 · 길만)
  if (fenceOn(s) && u < FENCE_U + .6 && u > FENCE_U - .6) return false;
  if (Math.abs(u - LAMP_U) < .8 && (s % 30 + 30) % 30 < 1.5) return false;
  if (clearAt(s, u, 1.2)) return false;
  if (tunnelAt(s, u) !== null) return false;
  if (lotK(s) > .3 && u < westU(s) - 4) return false;
  for (const c of circles) if (Math.abs(c.s - s) < 3 && Math.hypot(c.s - s, c.u - u) < c.r + .8) return false;
  return true;
}
function buildGrass() {
  const tips = ['#a6cc5e', '#b7d167', '#93c255', '#c8d374', '#d6cf7c'].map(lin), flowers = ['#ffffff', '#f7e27a', '#f4bfd0', '#f2d23c'].map(lin);
  const pa = V3(), tb = {}; for (const t of trunkCircles) (tb[Math.floor(t.s / 4)] || (tb[Math.floor(t.s / 4)] = [])).push(t);
  const underTree = (s, u) => { const k = Math.floor(s / 4); for (let q = k - 1; q <= k + 1; q++) for (const t of tb[q] || []) if (Math.hypot(t.s - s, t.u - u) < t.r * 4.2) return true; return false; };   // 나무 밑엔 풀 대신 맨 그늘
  for (let s = S0 - 10; s < L + 40; s += .5) {
    const b = bucket('grass', s), sh = shoreU(s), uL = leveeU(s);
    for (let u = sh + .5; u < uL - .2; u += .5) {
      if (!plantOK(s, u, .15) || underTree(s, u)) continue;
      const nearPath = Math.min(Math.abs(u - WALK[0]), Math.abs(u - BIKE[1]));
      let dens = nearPath < 8 ? 2.0 : nearPath < 25 ? 1.2 : .7;
      const patch = fbm(s * .05, u * .07); dens *= patch > .62 ? 1.5 : patch < .34 ? .45 : 1;
      const cnt = dens * .25 * Q.grass; let n = Math.floor(cnt) + (R() < cnt % 1 ? 1 : 0);
      while (n--) {
        const ss = s + R() * .5, uu = u + R() * .5;
        const gy = groundY(ss, uu) - .01; P(ss, uu, gy, pa);
        const gc = groundCol(ss, uu, gy), hk = patch > .62 ? 1.3 : 1;
        const blades = 3 + Math.floor(R() * 3);
        for (let q = 0; q < blades; q++) {
          const h = RR(.16, .38) * hk, ang = R() * 6.28, w = RR(.07, .11), lean = RR(.15, .45);
          const bx = pa.x + RR(-.06, .06), bz = pa.z + RR(-.06, .06);
          const cxw = Math.cos(ang) * w, czw = Math.sin(ang) * w, lx = Math.cos(ang + 1.57) * lean * h, lz = Math.sin(ang + 1.57) * lean * h;
          const fl = 0;   // 풀 끝 꽃점 없앰
          const tip = R() < fl ? pick(flowers) : pick(tips); const kb = RR(.82, .95);
          b.p.push(bx - cxw, pa.y, bz - czw, bx + cxw, pa.y, bz + czw, bx + lx, pa.y + h, bz + lz);
          b.c.push(gc.r * kb, gc.g * kb, gc.b * kb, gc.r * kb, gc.g * kb, gc.b * kb, tip.r, tip.g, tip.b);
          b.w.push(0, 0, h * 1.1); b.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        }
      }
    }
  }
}
function addReeds(s, u, n, tall, ground) {
  const stem = lin('#a39b62'), plumes = ['#dccb9f', '#d2bd8c', '#e6dabb', '#c9b282'].map(lin);
  const b = bucket('grass', s); const pa = V3();
  for (let i = 0; i < n; i++) {
    const ss = s + RR(-1.4, 1.4), uu = u + RR(-1, 1); const gy = ground !== undefined ? ground : groundY(ss, uu);
    P(ss, uu, gy, pa); const h = RR(1.1, 1.8) * (tall || 1); const ang = R() * 6.28, lean = RR(.05, .2);
    const dx = Math.cos(ang) * lean * h, dz = Math.sin(ang) * lean * h, w = .03, cxw = Math.cos(ang + 1.57) * w, czw = Math.sin(ang + 1.57) * w;
    b.p.push(pa.x - cxw, pa.y, pa.z - czw, pa.x + cxw, pa.y, pa.z + czw, pa.x + dx, pa.y + h, pa.z + dz);
    b.c.push(stem.r * .8, stem.g * .8, stem.b * .8, stem.r * .8, stem.g * .8, stem.b * .8, stem.r, stem.g, stem.b); b.w.push(0, 0, h * .7); b.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    const pl = pick(plumes); const tx = pa.x + dx, ty = pa.y + h, tz = pa.z + dz;
    for (let k = 0; k < 9; k++) {
      const f = k / 8, a2 = ang + k * 2.4, len = RR(.16, .3) * (1 - f * .4), py = ty - .45 + f * .5;
      const px = tx - dx * (1 - f) * .25, pz = tz - dz * (1 - f) * .25;
      const ex = px + Math.cos(a2) * len * .55, ez = pz + Math.sin(a2) * len * .55, wx = Math.cos(a2 + 1.57) * .018, wz = Math.sin(a2 + 1.57) * .018;
      b.p.push(px - wx, py, pz - wz, px + wx, py, pz + wz, ex, py + len * .6, ez);
      b.c.push(pl.r * .7, pl.g * .7, pl.b * .7, pl.r * .8, pl.g * .8, pl.b * .8, pl.r * 1.05, pl.g * 1.05, pl.b * 1.05); b.w.push(h * .55, h * .55, h * .85); b.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
  }
}
/* trees: sampled from a noise field (no rows, no clumps, no knife edges), plus willows at the water and street trees on the levee top */
function buildTrees() {
  const placed = [], far = (s, u, r) => !placed.some(p => Math.abs(p[0] - s) < r && Math.hypot(p[0] - s, p[1] - u) < r);
  const tries = MOBILE ? 9000 : 16000;
  for (let i = 0; i < tries; i++) {
    const s = RR(-60, L + 40), sh = shoreU(s), uL = leveeU(s), u = RR(sh + 1, uL - .8);
    if (!plantOK(s, u, 2.2)) continue;
    const width = uL - sh, inStrip = u > BIKE[1] + 1.4;
    const field = fbm(s * .012 + 11, u * .02 + 3);
    const p = inStrip ? (width < 30 ? .055 : .035) * (field > .45 ? 1.6 : .5) : .02 * (field > .55 ? 1.7 : .35) * parkK(s);
    if (R() > p * 9) continue;
    const r = inStrip ? RR(4.5, 9) : RR(7, 14); if (!far(s, u, r)) continue;
    placed.push([s, u]);
    addTree(s, u, R() < .12 ? 'tall' : R() < .3 ? 'deep' : 'green', RR(.85, 1.25));
  }
  // 물가 버드나무: 고르지 않은 간격, 물 쪽으로
  for (let s = -100; s < ENDC.p0[0]; s += RR(14, 46)) {
    if (CLEAR.some(r => r.noFence && s > r.s0 - 4 && s < r.s1 + 4) || Object.values(BRIDGE_S).some(b => Math.abs(s - b) < 18)) continue;
    if (fbm(s * .02, 7) < .38 || YB(s) > .1) continue;
    const sh = shoreU(s), u = fenceOn(s) ? RR(sh + .4, FENCE_U - .4) : RR(sh + .8, sh + 3.5);
    addTree(s, u, 'willow', RR(1.05, 1.35));
  }
  // 둑 위 가로수
  for (let s = -300; s < L + 300; s += RR(8, 11)) {
    if (Object.values(BRIDGE_S).some(b => Math.abs(s - b) < 20) || ALL_TUN.some(n => Math.abs(s - n) < 8)) continue;
    const u = leveeU(s) + RUN + 1.6; addTree(s, u + RR(-.3, .3), 'green', RR(.8, 1.0), H_LEV);
  }
  // 덤불 · 꽃 (둑 아래 화단: 불규칙)
  for (let i = 0; i < (MOBILE ? 2500 : 4200); i++) {
    const s = RR(-60, L + 40), uL = leveeU(s), u = RR(BIKE[1] + 1.6, uL - .5);
    if (!plantOK(s, u, 1.4) || fbm(s * .04 + 2, u * .1) < .48) continue;
    addBush(s, u, RR(.8, 1.4));   // 가로등 아래 알록달록한 꽃점 없앰
  }
  // 물가 갈대
  for (let s = -100; s < ENDC.p0[0]; s += 1.6) { if (fbm(s * .03, 2) < .5) continue; const sh = shoreU(s); if (clearAt(s, sh, 1.5) || YB(s) > .1 || Object.values(BRIDGE_S).some(b => Math.abs(s - b) < 14)) continue; addReeds(s, sh + RR(.2, 1.4), Math.round(RR(3, 8) * Q.grass + 1)); }
}

