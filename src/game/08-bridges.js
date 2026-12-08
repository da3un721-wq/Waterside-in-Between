/* =========================================================
   7. bridges (틈에 있는 물가 다리 모양) — built in the old bridge frame (x along river, z across, RIV=350), then mapped onto the river with P()
   ========================================================= */
const RIV = 350;
class MG { constructor() { this.p = []; this.c = []; }
  add(g, m, col) { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); const Pp = g.attributes.position, k = new THREE.Color(col).convertSRGBToLinear().multiplyScalar(.84); for (let i = 0; i < Pp.count; i++) { this.p.push(Pp.getX(i), Pp.getY(i), Pp.getZ(i)); this.c.push(k.r, k.g, k.b); } }
  mesh(mat, sb) { if (!this.p.length) return null; const v = V3(), gw = this.glowFn ? [] : null; for (let i = 0; i < this.p.length; i += 3) { if (gw) gw.push(this.glowFn(this.p[i], this.p[i + 1], this.p[i + 2])); P(sb + this.p[i], this.p[i + 2] - (RIV + 5), this.p[i + 1], v); this.p[i] = v.x; this.p[i + 1] = v.y; this.p[i + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (gw) g.setAttribute('aGlow', new THREE.Float32BufferAttribute(gw, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; scene.add(o); return o; } }
const _vX = V3(1, 0, 0), UBOX = new THREE.BoxGeometry(1, 1, 1), UCYL = new THREE.CylinderGeometry(.5, .5, 1, 8).rotateZ(Math.PI / 2);
function bm(G, p, q, w, h, col, round) { const a = V3(...p), b = V3(...q), d = b.clone().sub(a), Ln = d.length(); if (Ln < 1e-3) return; G.add(round ? UCYL : UBOX, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(_vX, d.normalize()), V3(Ln, h, w)), col); }
function bb(G, x, y, z, w, h, d, col) { G.add(new THREE.BoxGeometry(w, h, d, 1, 1, Math.max(1, Math.ceil(d / 30))), new THREE.Matrix4().makeTranslation(x, y, z), col); }
function bc(G, x, y0, y1, z, r0, r1, col, seg = 10) { G.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), new THREE.Matrix4().makeTranslation(x, (y0 + y1) / 2, z), col); }
const matBR = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85, metalness: 0, side: THREE.DoubleSide });
const GLOWS = [], BMATS = [];
const ARCHMAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .6, emissive: lin('#ff9a48'), emissiveIntensity: 0, side: THREE.DoubleSide });
ARCHMAT.onBeforeCompile = sh => {   // 빛의 세기를 꼭짓점마다 (아치 → 접속 트러스 끝으로 갈수록 서서히 어두워짐)
  sh.vertexShader = 'attribute float aGlow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
  sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow;');
  liteFog(sh);
};
ARCHMAT.customProgramCacheKey = () => 'arch-glow';
const ARCHMAT2 = ARCHMAT.clone(); ARCHMAT2.emissive = lin('#ffe7bf'); ARCHMAT2.onBeforeCompile = ARCHMAT.onBeforeCompile; ARCHMAT2.customProgramCacheKey = () => 'arch-glow';
/* 교각 조명: 물가에서 위로 비추는 빛 (아래가 밝고 위로 갈수록 옅어짐), 밤에만 */
const PIERMATS = [];
const glowMat = () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x000000 }); GLOWS.push(m); return m; };
function ribTruss(G, Gl, X, z0, z1, yT, dp, N, c1, c2, w1, w2, glowCol, hang, deckY, hangCol) { let pT = null, pB = null;
  for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, z = (z0 + z1) / 2 + t * (z1 - z0) / 2, T = [X, yT(t), z], B = [X, yT(t) - dp(t), z];
    if (pT) { bm(G, pT, T, w1, w1, c1); bm(G, pB, B, w1 * .92, w1 * .92, c2); bm(G, pT, B, w2, w2, c1); bm(G, pB, T, w2, w2, c1); if (glowCol && Gl) bm(Gl, [pT[0], pT[1] + w1 * .6, pT[2]], [X, T[1] + w1 * .6, z], .35, .35, glowCol); }
    bm(G, T, B, w2 * .9, w2 * .9, c1); if (hang && i % 2 === 0 && B[1] > deckY + 3) bm(G, B, [X, deckY + 1.2, z], .35, .35, hangCol || '#f2eee6', 1); pT = T; pB = B; } }
function cables(G, from, tos, col, r = .22) { for (const t of tos) bm(G, from, t, r, r, col, 1); }
function deckB(G, b) { const { hw, y } = b, z0 = -RIV - 260, z1 = b.sEnd || RIV + 260, zc = (z0 + z1) / 2, Ln = z1 - z0;
  bb(G, 0, y - 1.5, zc, 2 * hw, 3, Ln, b.c || '#cfc9be'); bb(G, 0, y + .03, zc, 2 * (hw - 4), .06, Ln, '#55585d');
  for (const sx of [-1, 1]) { bb(G, sx * (hw - 2), y + .12, zc, 4, .24, Ln, '#d6d0c3'); bb(G, sx * (hw - .1), y + .8, zc, .18, 1.1, Ln, '#e4e0d8'); }
  for (let z = z0 + 6; z < z1; z += 16) for (const sx of [-1, 1]) { bb(G, sx * (hw - .6), y + 2.2, z, .14, 4.2, .14, '#d8d8d2'); } }
function piersB(G, b) { const { hw, y } = b; const zs = b.piers || [...Array(9)].map((_, i) => -RIV + 50 + i * 95).filter(z => z < RIV - 40);
  for (const z of zs) { if ((b.free || []).some(f => z > f[0] && z < f[1])) continue; for (const sx of [-1, 1]) bb(G, sx * hw * .45, (y - 3 + WATER_Y - 4) / 2, z, hw * .5, y - 3 - WATER_Y + 4, 4.2, '#b0aba1'); bb(G, 0, y - 3.4, z, hw * 1.8, 1.6, 5, '#bdb8ae'); }
  const zl = leveeU(b.s) + RUN + ROADW + 10 + RIV + 5; if (!b.sEnd) for (const sx of [-1, 1]) bb(G, sx * hw * .45, (y - 3 + H_LEV) / 2, zl, hw * .5, y - 3 - H_LEV, 4.2, '#b0aba1');
  for (const sx of [-1, 1]) bb(G, sx * hw * .45, (y - 3 + H_LEV) / 2, -RIV - 120, hw * .5, y - 3 - H_LEV, 4.2, '#b0aba1'); }
const BS = {};
BS.banghwa = (b, G0, Gl) => { const G = b.Ga || G0, { y } = b, HB = b.hw + 1, OR = '#f07c32', OR2 = '#d8682a', A = 155, yT = t => y - 5 + 58 * (1 - t * t), dp = t => 4.6 + 4.4 * (1 - t * t);
  for (const s of [-1, 1]) ribTruss(G, Gl, s * HB, -A, A, yT, dp, 40, OR, OR2, 3.2, 1.15, '#ffa040', 1, y, '#f4efe4');
  for (let i = 0; i <= 40; i++) { const t = -1 + 2 * i / 40, z = t * A, yy = yT(t); if (yy - dp(t) < y + 11) continue; bm(G, [-HB, yy, z], [HB, yy, z], 1.2, 1.2, OR); if (i < 40) { const z1 = (t + .05) * A, y1 = yT(t + .05); bm(G, [-HB, yy, z], [HB, y1, z1], .8, .8, OR2); bm(G, [HB, yy, z], [-HB, y1, z1], .8, .8, OR2); } }
  for (const [zo, zi] of [[-290, -A], [290, A]]) for (const s of [-1, 1]) { const X = s * HB; let pT = null, pB = null; for (let i = 0; i <= 14; i++) { const q = i / 14, z = zo + (zi - zo) * q, T = [X, y + 1.6, z], B = [X, y - 1.4 - 8 * q * q, z];
    if (pT) { bm(G, pT, T, 2.4, 2.4, OR); bm(G, pB, B, 2.6, 2.6, OR2); if (i % 2) bm(G, pT, B, 1, 1, OR); else bm(G, pB, T, 1, 1, OR); bm(Gl, [pB[0] + s * 1.4, pB[1] - .6, pB[2]], [X + s * 1.4, B[1] - .6, z], .3, .3, '#ffa040'); } bm(G, T, B, .9, .9, OR); pT = T; pB = B; } } };
BS.magok = (b, G, Gl) => { const y = 16.5, za = -RIV - 70, zb = RIV + 40, zc = (za + zb) / 2, Ln = zb - za, TB = '#8fb0c6'; bb(G, 0, y - .5, zc, 9, 1, Ln, '#d9dde0');
  for (const sd of [-1, 1]) { bb(G, sd * 4.3, y - 1.3, zc, .6, .8, Ln, TB); bb(G, sd * 4.3, y - 5.4, zc, .6, .8, Ln, TB); bb(G, sd * 4.55, y + .55, zc, .15, 1.1, Ln, '#e4e4e0');
    for (let zz = za; zz < zb - 8; zz += 8) { bm(G, [sd * 4.3, y - 1.3, zz], [sd * 4.3, y - 5.4, zz + 4], .45, .45, TB); bm(G, [sd * 4.3, y - 5.4, zz + 4], [sd * 4.3, y - 1.3, zz + 8], .45, .45, TB); }
  }   // 마곡철교 위 전차선 기둥 없앰
  for (let zz = -RIV + 40; zz < RIV - 20; zz += 110) { bc(G, 0, WATER_Y - 1, y - 6, zz, 3, 2.4, '#e9e8e3', 16); bb(G, 0, y - 6.4, zz, 10.5, 1.6, 4.5, '#e9e8e3'); }
  bb(G, 0, (y - 5.8 + H_LEV) / 2, leveeU(b.s) + RUN + 8 + RIV + 5, 8, y - 5.8 - H_LEV, 4.5, '#d8d7d1'); };
BS.yanghwa = (b, G0, Gl) => { const G = b.Ga || G0; const { y } = b, GR_ = '#aebac6', GR2 = '#8f9dab'; for (const s of [-1, 1]) { const X0 = s * b.hw * .5;
  for (const e of [-1, 1]) { const X = X0 + e * b.hw * .45; let p = null; for (let i = 0; i <= 24; i++) { const t = -1 + i / 12, z = -20 + t * 75, q = [X, y + 26 * (1 - t * t) + 1, z]; if (p) { bm(G, p, q, 2, 2.4, GR_); bm(Gl, [p[0], p[1] + 1.4, p[2]], [q[0], q[1] + 1.4, q[2]], .3, .3, '#fff3dc'); } if (i % 2 === 0 && q[1] > y + 3) bm(G, q, [X, y + 1, z], .3, .3, '#e8e6e0', 1); p = q; } }
  for (let i = 0; i <= 12; i++) { const t = -1 + i / 6, z = -20 + t * 75, yy = y + 26 * (1 - t * t) + 1; if (yy > y + 9) bm(G, [X0 - b.hw * .45, yy, z], [X0 + b.hw * .45, yy, z], .8, .8, GR2); } } };
BS.seogang = (b, G, Gl) => { const { y } = b, RD = '#d0452e', zc = -40, A = 80, H = 38; for (const s of [-1, 1]) { const X = s * (b.hw + .5); let p = null; const P_ = [];
  for (let i = 0; i <= 30; i++) { const t = -1 + i / 15, z = zc + t * A, yy = y + H * (1 - t * t) + 1, xx = X - s * 3 * (1 - t * t); const q = [xx, yy, z]; P_.push(q); if (p) { bm(G, p, q, 2.6, 2.8, RD); bm(Gl, [p[0], p[1] + 1.6, p[2]], [q[0], q[1] + 1.6, q[2]], .3, .3, '#ff9a80'); } p = q; }
  for (let i = 2; i < P_.length - 2; i += 2) { const q = P_[i]; for (const dz of [-18, 18]) bm(G, q, [X, y + 1, q[2] + dz], .22, .22, '#f2eee6', 1); } }
  for (let i = 3; i <= 27; i += 2) { const t = -1 + i / 15, z = zc + t * A, yy = y + H * (1 - t * t) + 1; if (yy > y + 12) bm(G, [-b.hw + 2.5 * (1 - t * t), yy, z], [b.hw - 2.5 * (1 - t * t), yy, z], 1.1, 1.1, RD); } };
BS.rail4 = (b, G, Gl) => {   // 한강철교: 강 위는 트러스, 땅 위는 판형 거더 (끝에서 끊기지 않게 문형 프레임으로 마감), 선로 4줄
  const { y } = b, ST = '#6f7f8c', ST2 = '#5d6b77', za = -RIV - 300, zb = RIV + 300, span = 62, z0 = -RIV + 6, nS = Math.floor((2 * RIV - 12) / span), zE = z0 + nS * span;
  for (const X of [-27, -9, 9, 27]) {
    bb(G, X, y - 1.2, (za + zb) / 2, 8, 1.6, zb - za, '#8a8f96'); bb(G, X, y - .38, (za + zb) / 2, 5.6, .1, zb - za, '#6d6a66');
    for (const r of [-.72, .72]) bb(G, X + r, y - .25, (za + zb) / 2, .1, .14, zb - za, '#3a3d42');
    for (let k = 0; k <= nS; k++) { const z = z0 + k * span; bb(G, X, (y - 2 + WATER_Y - 4) / 2, z, 7, y - 2 - WATER_Y + 4, 5, '#9a8c7c'); }
    for (let k = 0; k < nS; k++) { const z = z0 + k * span; for (const sd of [-1, 1]) { const xs = X + sd * 3.6; for (let q = 0; q < 7; q++) { const a = z + q * 8.857, c = a + 8.857; bm(G, [xs, y + 8, a], [xs, y + 8, c], .6, .6, ST); bm(G, [xs, y, a], [xs, y, c], .6, .6, ST); bm(G, [xs, y, a], [xs, y + 8, a], .45, .45, ST2); bm(G, [xs, (q % 2 ? y : y + 8), a], [xs, (q % 2 ? y + 8 : y), c], .4, .4, ST); } bm(G, [xs, y, z + span], [xs, y + 8, z + span], .45, .45, ST2); }
      for (let q = 0; q <= 7; q += 2) bm(G, [X - 3.6, y + 8, z + q * 8.857], [X + 3.6, y + 8, z + q * 8.857], .35, .35, ST2); }
    for (const z of [z0, zE]) { bb(G, X, y + 8.3, z, 8, .9, .9, ST2); for (const sd of [-1, 1]) bb(G, X + sd * 3.6, y + 4, z, .8, 8.6, .9, ST2); }   // 문형 프레임
    for (const [a1, a2] of [[za, z0], [zE, zb]]) { for (const sd of [-1, 1]) bb(G, X + sd * 3.7, y - .1, (a1 + a2) / 2, .3, 2.4, a2 - a1, ST); for (let z = a1 + 8; z < a2 - 4; z += 30) { const u = z - (RIV + 5); if (onLane(b.s + X, u, 1.5) || tunnelAt(b.s + X, u) !== null) continue; bb(G, X, (y - 2 - 3) / 2, z, 5.5, y + 1, 3.5, '#a8a29a'); } }
  } };
/* 지하철 1호선 전동차: 둥근 지붕 스테인리스 차체 + 파란 띠 + 문 4개 + 창, 운전실 앞면, 대차 · 바퀴, 지붕 냉방기 · 팬터그래프. 밤엔 창 · 전조등이 빛남 */
const TRAINS = [], TRAINMATS = {};
const trainSide = lit => canvasTex(1024, 128, (g, w, h) => {
  if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h);
  const doors = [118, 372, 626, 880], dw = 64, win = (x0, x1) => { g.fillRect(x0, 24, x1 - x0, 40); };
  if (!lit) { g.fillStyle = '#1f4f9c'; g.fillRect(0, 86, w, 13); g.fillStyle = '#e8573c'; g.fillRect(0, 100, w, 3); }
  for (const x of doors) { if (!lit) { g.fillStyle = '#c2c9ce'; g.fillRect(x - dw / 2, 12, dw, 114); g.fillStyle = '#7d868d'; g.fillRect(x - 1, 12, 2, 114); } g.fillStyle = lit ? '#ffe9bf' : '#24303b'; g.fillRect(x - dw / 2 + 6, 22, dw / 2 - 9, 44); g.fillRect(x + 3, 22, dw / 2 - 9, 44); }
  g.fillStyle = lit ? '#fff1d4' : '#2b3946'; const edges = [0, ...doors.flatMap(x => [x - dw / 2, x + dw / 2]), w];
  for (let i = 0; i < edges.length; i += 2) { const x0 = edges[i] + 14, x1 = edges[i + 1] - 14; if (x1 - x0 < 40) continue; const n = Math.max(1, Math.round((x1 - x0) / 90)); for (let k = 0; k < n; k++) win(x0 + (x1 - x0) * k / n + 3, x0 + (x1 - x0) * (k + 1) / n - 3); }
});
const trainFront = lit => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = lit ? '#000' : '#cfd5d9'; g.fillRect(0, 0, w, h);
  if (!lit) { g.fillStyle = '#1f2830'; g.beginPath(); g.moveTo(26, 40); g.lineTo(230, 40); g.lineTo(220, 128); g.lineTo(36, 128); g.closePath(); g.fill(); g.fillStyle = '#1f4f9c'; g.fillRect(0, 168, w, 18); g.fillStyle = '#9aa3aa'; g.fillRect(104, 60, 48, 150); }
  g.fillStyle = lit ? '#fffbe8' : '#f4f1e4'; for (const x of [40, 216]) { g.beginPath(); g.arc(x, 200, 12, 0, 6.3); g.fill(); }
  g.fillStyle = lit ? '#ff3b2a' : '#b8382c'; for (const x of [70, 186]) { g.beginPath(); g.arc(x, 200, 7, 0, 6.3); g.fill(); }
  if (lit) { g.fillStyle = '#ffe2a8'; g.fillRect(110, 66, 36, 40); }
});
function trainCar(lead) {
  const grp = new THREE.Group(), M_ = TRAINMATS;
  const sh = new THREE.Shape(), W = 1.56, Hh = 3.45, r = .55; sh.moveTo(-W, .55); sh.lineTo(W, .55); sh.lineTo(W, Hh - r); sh.quadraticCurveTo(W, Hh, W - r, Hh); sh.lineTo(-W + r, Hh); sh.quadraticCurveTo(-W, Hh, -W, Hh - r); sh.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 19, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -9.5), M_.body); body.castShadow = true; grp.add(body);
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(19, 2.38), M_.side); p.rotation.y = sd * Math.PI / 2; p.position.set(sd * (W + .012), 1.78, 0); grp.add(p); }
  for (const z of [-6.9, 6.9]) { const bg = new THREE.Mesh(new THREE.BoxGeometry(2.4, .45, 2.6), M_.dark); bg.position.set(0, .38, z); grp.add(bg); for (const dz of [-.85, .85]) for (const x of [-.78, .78]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .14, 10).rotateZ(Math.PI / 2), M_.dark); wh.position.set(x, .4, z + dz); grp.add(wh); } }
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.9, .5, 13), M_.dark); skirt.position.set(0, .42, 0); grp.add(skirt);
  for (const z of [-5, 5]) { const ac = new THREE.Mesh(new THREE.BoxGeometry(1.7, .35, 3.2), M_.roof); ac.position.set(0, Hh + .12, z); grp.add(ac); }
  if (!lead) { const pg = new THREE.Group(); for (const [a, b] of [[[-.5, 0, 0], [0, .9, .6]], [[.5, 0, 0], [0, .9, .6]], [[0, .9, .6], [0, 1.6, -.2]]]) { const t = tube(V3(...a), V3(...b), .03, 4); pg.add(new THREE.Mesh(t, M_.dark)); } const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, .05, .12), M_.dark); bar.position.set(0, 1.6, -.2); pg.add(bar); pg.position.set(0, Hh + .05, -7.5); grp.add(pg); }
  const gw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, .5), M_.dark); gw.position.set(0, 1.9, 9.7); grp.add(gw);
  if (lead) for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.9), M_.front); f.position.set(0, 2.0, sd * 9.505); if (sd < 0) f.rotation.y = Math.PI; grp.add(f);
    const gl = new THREE.Sprite(M_.glow); gl.position.set(0, 1.3, sd * 10.6); gl.scale.set(4.5, 2.4, 1); grp.add(gl); }
  grp.matrixAutoUpdate = false; scene.add(grp); return grp;
}
function buildTrains() {
  const M_ = TRAINMATS; M_.body = new THREE.MeshStandardMaterial({ color: lin('#d3d9dd'), metalness: .45, roughness: .32, flatShading: true });
  M_.side = new THREE.MeshStandardMaterial({ map: trainSide(false), transparent: true, alphaTest: .4, emissive: lin('#ffffff'), emissiveMap: trainSide(true), emissiveIntensity: 0, roughness: .3, metalness: .2, side: THREE.DoubleSide });
  M_.front = new THREE.MeshStandardMaterial({ map: trainFront(false), emissive: lin('#ffffff'), emissiveMap: trainFront(true), emissiveIntensity: 0, roughness: .35 });
  M_.dark = new THREE.MeshStandardMaterial({ color: lin('#2a2e33'), roughness: .7 }); M_.roof = new THREE.MeshStandardMaterial({ color: lin('#b7bdc2'), roughness: .5, metalness: .3 });
  M_.glow = new THREE.SpriteMaterial({ map: texGlow, color: lin('#fff2d0'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const sb = BRIDGE_S.rail, y = 17 - .18;
  for (const [X, dir, z0] of [[-9, 1, -RIV - 200], [9, -1, RIV + 100], [-27, 1, RIV - 300], [27, -1, -RIV + 150]]) { const cars = []; for (let k = 0; k < 6; k++) cars.push(trainCar(k === 0 || k === 5)); TRAINS.push({ X, dir, z: z0, cars, sb, y, v: RR(15, 19), wait: 0, a: -RIV - 320, b: RIV + 320 }); }
  // 마곡철교 (공항철도): 선로 두 줄, 6량
  for (const [X, dir, z0] of [[-1.8, 1, -RIV - 40], [1.8, -1, RIV - 120]]) { const cars = []; for (let k = 0; k < 6; k++) cars.push(trainCar(k === 0 || k === 5)); TRAINS.push({ X, dir, z: z0, cars, sb: BRIDGE_S.magok, y: 16.5, v: RR(17, 21), wait: 0, a: -RIV - 70, b: RIV + 40 }); }
}
function updateTrains(dt) {
  for (const t of TRAINS) { if (t.wait > 0) { t.wait -= dt; continue; } t.z += t.dir * t.v * dt;
    if (t.z > t.b + 130 || t.z < t.a - 130) { t.z = t.dir > 0 ? t.a - 130 : t.b + 130; t.wait = RR(4, 14); }
    t.cars.forEach((g, k) => { const zc = t.z - t.dir * k * 19.9, mm = M(t.sb + t.X, zc - (RIV + 5), t.y, Math.PI / 2 + (t.dir > 0 ? 0 : Math.PI)); g.matrix.copy(mm); g.matrixWorldNeedsUpdate = true; g.visible = zc > t.a && zc < t.b; }); }
}
BS.hangang = (b, G0, Gl) => { const G = b.Ga || G0; const { y } = b, AG = '#9fb3a8', AG2 = '#839a8e'; for (const s of [-1, 1]) for (const e of [-1, 1]) { const X = s * b.hw * .5 + e * b.hw * .42;
  for (const [a0, a1] of [[40, 143], [143, 246], [246, RIV - 2]]) { let p = null; const zc = (a0 + a1) / 2, A = (a1 - a0) / 2; for (let i = 0; i <= 16; i++) { const t = -1 + i / 8, z = zc + t * A, q = [X, y + 17 * (1 - t * t) + .5, z]; if (p) { bm(G, p, q, 1.3, 1.5, AG); bm(Gl, [p[0], p[1] + .9, p[2]], [q[0], q[1] + .9, q[2]], .25, .25, '#fff0d0'); } if (i % 2 === 0 && q[1] > y + 2) bm(G, q, [X, y, z], .22, .22, AG2, 1); p = q; } } }
  for (const s of [-1, 1]) for (const [a0, a1] of [[40, 143], [143, 246], [246, RIV - 2]]) for (let i = 2; i <= 14; i += 4) { const t = -1 + i / 8, z = (a0 + a1) / 2 + t * (a1 - a0) / 2, yy = y + 17 * (1 - t * t) + .5; if (yy > y + 9) bm(G, [s * b.hw * .5 - b.hw * .42, yy, z], [s * b.hw * .5 + b.hw * .42, yy, z], .5, .5, AG2); } };
BS.dongjak = (b, G, Gl) => { const { y } = b, BL = '#4f7fb8', BL2 = '#3d6699', A = 110, yT = t => y + 30 * (1 - t * t) + 1.5, dp = t => 2.2 + 2.8 * (1 - t * t);
  for (const s of [-1, 1]) ribTruss(G, Gl, s * 5, -A, A, yT, dp, 26, BL, BL2, 1.5, .6, '#9fd0ff', 1, y, '#e8eef4');
  for (let i = 2; i <= 24; i += 2) { const t = -1 + i / 13, yy = yT(t); if (yy > y + 10) bm(G, [-5, yy, t * A], [5, yy, t * A], .7, .7, BL2); }
  bb(G, 0, y + .2, 0, 7, .4, 2 * RIV + 520, '#6c8f6a');
  for (const z of [-RIV + 40, RIV - 40]) { bb(G, b.hw + 5, y + 3, z, 9, 6, 20, '#dfe9ef'); bb(G, b.hw + 5, y + 6.3, z, 10, .5, 21, '#f2efe8'); bb(Gl, b.hw + .4, y + 3, z, .2, 4.4, 18, '#ffe3b0'); } };
BS.olympic = (b, G, Gl) => { const { y } = b, WH = '#e8e4dc', TOP = y + 86; for (const [dx, dz] of [[-3, -7], [3, -7], [-3, 7], [3, 7]]) bm(G, [dx, y, dz], [dx * .25, TOP, dz * .2], 2.4, 2.4, WH);
  bc(G, 0, TOP, TOP + 6, 0, 1.8, 1.2, WH); bc(Gl, 0, TOP + 6, TOP + 13, 0, 2.2, .4, '#ffb347', 7);
  const tos = []; for (let k = 1; k <= 12; k++) for (const sz of [-1, 1]) for (const sx of [-1, 1]) tos.push([sx * 1.2, y + 1, sz * (12 + k * 11)]); cables(G, [0, TOP - 4, 0], tos, '#f4f2ee', .18); };
BS.jamsil_rail = (b, G) => { const { y } = b; bb(G, 0, y + .2, 0, 6, .3, 2 * RIV + 520, '#6b6f76'); for (const s of [-1, 1]) bb(G, s * 3.2, y + 1.2, 0, .3, 2, 2 * RIV + 520, '#7d98b4'); };
BS.girder = (b, G) => { const { y } = b; for (const s of [-1, 1]) bb(G, s * (b.hw - 3), y - 2.6, 0, 4, 2.2, 2 * RIV + 520, b.gc || '#b9b4ab'); };
BS.cable = (b, G) => { const { y } = b; for (const zc of [-120, 120]) { for (const s of [-1, 1]) bm(G, [s * (b.hw + 1), y - 6, zc], [s * (b.hw * .4), y + 62, zc], 2.6, 3.2, '#e6e2da'); bb(G, 0, y + 40, zc, b.hw * 1.4, 2, 3, '#e6e2da');
  const tos = []; for (let k = 1; k <= 8; k++) for (const sz of [-1, 1]) for (const sx of [-1, 1]) tos.push([sx * (b.hw - 1), y + 1, zc + sz * k * 13]); for (const sx of [-1, 1]) cables(G, [sx * b.hw * .45, y + 58, zc], tos.filter(t => Math.sign(t[0]) === sx), '#f4f2ee', .16); } };
/* 반포대교 (위) + 잠수교 (아래) + 달빛무지개분수 */
BS.banpo = (b, G, Gl) => { const y = 21, za = -RIV - 260, zb = RIV + 260; bb(G, 0, y + 2.75, (za + zb) / 2, 26, 2.5, zb - za, '#bdb8ad'); for (const s of [-1, 1]) bb(G, s * 12.6, y + 4.6, (za + zb) / 2, .25, 1.2, zb - za, '#e4e0d8');
  for (let z = -320; z <= 320; z += 80) for (const s of [-1, 1]) { bb(G, s * 9, (y + 1.5 + WATER_Y - 3) / 2, z, 2.6, y + 1.5 - WATER_Y + 3, 3, '#a9a59c'); }
  for (const s of [-1, 1]) bb(G, s * 13.2, y + 3.0, (za + zb) / 2, .5, .35, zb - za, '#8a8f96'); };   // 분수 노즐 관 (난간 바깥)
/* 달빛무지개분수: 다리 양옆에서 뿜어 나와 강으로 떨어지는 물줄기 막 (낮엔 흰 물보라, 밤엔 무지개 조명) */
const fountainMats = [], FOUNT_MESH = [];   // 무지개분수: 멀리서는 안 보이게 (안개를 안 타는 재질이라)
function buildFountain() {
  const sb = BRIDGE_S.banpo, y0 = 24.1, zA = -RIV + 12, zB = RIV - 78, NZ = 260, NT = 16;
  const mk = (sd, layer) => {
    const pos = [], uv = [], idx = [], v = V3();
    for (let i = 0; i <= NZ; i++) { const z = lerp(zA, zB, i / NZ), Lx = (layer ? 26 : 21) + 5 * Math.sin(z * .045) + 2.5 * Math.sin(z * .17 + sd);
      for (let j = 0; j <= NT; j++) { const t = j / NT, up = layer ? 5 : 3, x = sd * (13.6 + Lx * t), yy = y0 + up * t - (y0 - WATER_Y + up) * t * t; P(sb + x, z - (RIV + 5), yy, v); pos.push(v.x, v.y, v.z); uv.push(z, t); }
      if (i < NZ) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: timeU, uNight: { value: 0 }, uDay: { value: new THREE.Color(1, 1, 1) }, uL: { value: layer } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;uniform float uTime,uNight,uL;uniform vec3 uDay;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
        vec3 hue(float x){return clamp(abs(fract(x+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
        void main(){float z=vU.x,t=vU.y;
          float jets=n(vec2(z*2.2,0.))*.6+n(vec2(z*.35,uTime*.3))*.4;
          float flow=n(vec2(z*1.6+uL*7.,t*9.-uTime*3.2))*.6+n(vec2(z*4.,t*22.-uTime*6.))*.4;
          float a=(.25+.75*flow)*(.45+.55*jets)*smoothstep(0.,.06,t)*(1.-smoothstep(.82,1.,t))*mix(.55,.3,uL);
          a*=mix(1.,.55,smoothstep(.3,1.,t));
          vec3 day=uDay*(.82+.18*flow);vec3 nite=hue(z*.004+uTime*.04+t*.15)*1.6+vec3(.15);
          vec3 c=mix(day*vec3(1.08,1.12,1.16),nite,uNight);gl_FragColor=vec4(c,min(1.,a*mix(2.7,1.4,uNight)));}` });
    fountainMats.push(m); const o = new THREE.Mesh(g, m); FOUNT_MESH.push(o); o.renderOrder = 2; o.frustumCulled = false; scene.add(o);
  };
  for (const sd of [-1, 1]) { mk(sd, 0); mk(sd, 1); }
  // 물보라 (떨어지는 자리)
  const pos = [], uv = [], idx = [], v = V3(); let k = 0;
  for (const sd of [-1, 1]) for (let i = 0; i <= 120; i++) { const z = lerp(zA, zB, i / 120), x = sd * (13.6 + 23 + 5 * Math.sin(z * .045)); for (const [yy, t] of [[WATER_Y, 0], [WATER_Y + 4.5, 1]]) { P(sb + x, z - (RIV + 5), yy, v); pos.push(v.x, v.y, v.z); uv.push(z, t); } if (i < 120) { const a = k; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } k += 2; if (i === 120) k += 0; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx.filter((_, i) => true));
  const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: timeU, uNight: { value: 0 }, uDay: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;uniform float uTime,uNight;uniform vec3 uDay;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
      void main(){float m=n(vec2(vU.x*.8,vU.y*3.-uTime*.6))*.7+n(vec2(vU.x*2.5,vU.y*6.-uTime*1.3))*.3;float a=m*(1.-vU.y)*(1.-vU.y)*.4;gl_FragColor=vec4(mix(uDay,vec3(.8,.85,1.),uNight),a*(1.-uNight*.4));}` });
  fountainMats.push(mm); const o = new THREE.Mesh(g, mm); FOUNT_MESH.push(o); o.renderOrder = 2; o.frustumCulled = false; scene.add(o);
}
function bridge(b) {
  b.hw = b.hw || 13; b.y = b.y || 20; b.s = BRIDGE_S[b.k];
  const G = new MG(), Gl = new MG();
  if (!['double', 'rail4', 'magok', 'banpo'].includes(b.t)) { deckB(G, b); piersB(G, b); }
  if (b.t === 'hangang' || b.t === 'yanghwa') { b.Ga = new MG(); b.Ga.glowFn = (x, y) => .55 + .45 * smooth(b.y, b.y + 18, y); b.gaMat = ARCHMAT2; }   // 한강대교 · 양화대교 아치: 따뜻한 흰빛
  if (b.t === 'banghwa') { b.Ga = new MG(); b.Ga.glowFn = (x, y, z) => { const a = Math.abs(z); return (a <= 150 ? 1 : 1 - smooth(150, 300, a) * .92) * (.75 + .25 * smooth(b.y, b.y + 30, y)); }; }   // 아치 · 트러스는 따로: 밤에 그 자체가 은은한 주황빛 (물길 한강 산책의 서강대교처럼)
  BS[b.t](b, G, Gl);
  if (b.Ga) b.Ga.mesh(b.gaMat || ARCHMAT, b.s);
  const mt = matBR.clone(); mt.userData.tint = b.tint; BMATS.push(mt); G.mesh(mt, b.s); Gl.mesh(glowMat(), b.s);
  bridgeLights(b);
}
const HALO = { pts: [], mat: null };
/* 밤 다리 조명: 상판 양쪽 가로등 (빛이 노랗게 번짐) + 상판 아래 가장자리 금빛 줄 + 교각 머리 조명 */
const MAPO_PAL = ['#dff0ff', '#00f07a', '#00c8ff', '#2f5cff', '#dff0ff', '#ff2f55', '#00f07a', '#00c8ff'].map(h => new THREE.Color(h));
function mapoLed(z) { const t = (z + 2000) / 70, i = Math.floor(t), k = t - i, a = MAPO_PAL[i % MAPO_PAL.length], b = MAPO_PAL[(i + 1) % MAPO_PAL.length]; return a.clone().lerp(b, smooth(.75, 1, k)).multiplyScalar(1.05); }
function vStrip(b, x, y0, y1, z0, z1, colAt) { const at = (xx, z, y) => P(b.s + xx, z - (RIV + 5), y), g = new THREE.BufferGeometry(), pos = [], n = Math.ceil((z1 - z0) / 3), zs = [];
  for (let i = 0; i < n; i++) { const za = lerp(z0, z1, i / n), zb = lerp(z0, z1, (i + 1) / n), a = at(x, za, y0), b2 = at(x, zb, y0), c = at(x, zb, y1), d = at(x, za, y1); pos.push(...a.toArray(), ...b2.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()); zs.push((za + zb) / 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); add('neon', b.s, g, null, (cy, ny, f) => colAt(zs[Math.floor(f / 2)]), { jit: 0, ao: 0 }); }
function bridgeLights(b) {
  const sb = b.s, top = b.t === 'banpo' ? b.y + 4 : b.t === 'magok' ? 16.5 : b.t === 'rail4' ? b.y - .4 : b.y, hw = b.t === 'magok' ? 4.6 : b.t === 'banpo' ? 13 : b.t === 'rail4' ? 31 : b.hw;
  const z0 = -RIV + 15, z1 = (b.sEnd ? Math.min(b.sEnd, RIV) : RIV) - 25, W = lin('#fff2cf'), GOLD = lin('#ffbe6e'), POLE = lin('#9aa1a7');
  const at = (x, z, y) => P(sb + x, z - (RIV + 5), y);
  if (b.t !== 'rail4' && b.t !== 'magok') for (let z = z0; z < z1; z += 34) for (const sd of [-1, 1]) {   // 가로등
    const A = at(sd * (hw - .5), z, top), m = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromAxisAngle(Y, yawAt(sb)), ONE);
    add('flat', sb, cyl(.09, .07, 7, 6), m, POLE, { jit: 0 }); add('flat', sb, box(.25, .12, 1.2).translate(-sd * .5, 7, 0), m, POLE, { jit: 0 }); add('blamp', sb, box(.4, .1, .4).translate(-sd * .9, 6.92, 0), m, W, { jit: 0, ao: 0 }); HALO.pts.push(V3(-sd * .9, 6.7, 0).applyMatrix4(m));
  }
  // 밤 다리 빛: 선을 긋지 않고, 교각 머리에서 위로 쏜 빛이 상판 아랫면 · 옆면 · 교각을 부드럽게 물들이는 식 (마포대교 야경처럼)
  if (['rail4', 'magok', 'banpo'].includes(b.t)) return;
  const zs = (b.piers || [...Array(9)].map((_, i) => -RIV + 50 + i * 95).filter(z => z < RIV - 40)).filter(z => !(b.free || []).some(f => z > f[0] && z < f[1]));
  const T = BRIDGE_TINT[b.k] || BRIDGE_TINT._, yb = top - 3.04, pos = [], col = [];
  const near = z => { let d = 1e9; for (const q of zs) d = Math.min(d, Math.abs(z - q)); return d; };
  const tint = z => { const c = T.warm.clone(); if (T.cool && Math.floor((z + 2000) / T.coolEvery) % 3 === 1) c.copy(T.cool); return c.multiplyScalar(T.k * (.38 + .62 * Math.exp(-Math.pow(near(z) / T.spread, 2)))); };
  const quad = (A, Bq, Cq, D, ca, cb, cc, cd) => { pos.push(...A.toArray(), ...Bq.toArray(), ...Cq.toArray(), ...A.toArray(), ...Cq.toArray(), ...D.toArray()); for (const c of [ca, cb, cc, ca, cc, cd]) col.push(c.r, c.g, c.b); };
  const n = Math.ceil((z1 - z0 + 40) / 4), BLK = new THREE.Color(0, 0, 0);
  for (let i = 0; i < n; i++) { const za = lerp(z0 - 20, z1 + 20, i / n), zb = lerp(z0 - 20, z1 + 20, (i + 1) / n), ca = tint(za), cb = tint(zb);
    // 상판 아랫면: 가장자리가 밝고 가운데로 갈수록 은은
    for (const [xa, xb, ka, kb] of [[-hw, -hw * .45, 1, .45], [-hw * .45, hw * .45, .45, .45], [hw * .45, hw, .45, 1]]) quad(at(xa, za, yb), at(xb, za, yb), at(xb, zb, yb), at(xa, zb, yb), ca.clone().multiplyScalar(ka), ca.clone().multiplyScalar(kb), cb.clone().multiplyScalar(kb), cb.clone().multiplyScalar(ka));
    // 상판 옆면: 아래가 밝고 위로 사라짐
    for (const sd of [-1, 1]) quad(at(sd * (hw + .06), za, top - 3), at(sd * (hw + .06), zb, top - 3), at(sd * (hw + .06), zb, top - .3), at(sd * (hw + .06), za, top - .3), ca.clone().multiplyScalar(.9), cb.clone().multiplyScalar(.9), BLK, BLK); }
  // 교각 기둥은 빛내지 않음
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 });
  m.onBeforeCompile = liteFog; m.customProgramCacheKey = () => 'litfog-wash'; m.userData.k = 1; PIERMATS.push(m); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; scene.add(o);
}
/* 다리마다 빛 색: warm 기본, cool 섞이는 구간 (마포대교: 복숭앗빛 주황 + 군데군데 푸른빛) */
const BRIDGE_TINT = {
  mapo: { warm: new THREE.Color('#ff6a2c'), cool: new THREE.Color('#2f6dff'), coolEvery: 95, k: .8, spread: 30 },
  hangang: { warm: new THREE.Color('#ff7a26'), k: .8, spread: 26 },
  yanghwa: { warm: new THREE.Color('#ffc890'), k: .75, spread: 24 },
  _: { warm: new THREE.Color('#ffc890'), k: .55, spread: 22 } };
function buildBridges() {
  bridge({ k: 'haengju', t: 'cable', hw: 15 });
  bridge({ k: 'banghwa', t: 'banghwa', hw: 16, free: [[-160, 160]], piers: [-330, -290, -155, 155, 290, 343], sEnd: RIV + 12, tint: '#ff8a3c' });
  bridge({ k: 'magok', t: 'magok', hw: 7 });
  // 양화대교 없앰 (마곡철교 ~ 마포대교 사이)
  bridge({ k: 'mapo', t: 'girder', hw: 14, gc: '#c9c4ba', tint: '#ffe8c8' });
  bridge({ k: 'rail', t: 'rail4', y: 17, tint: '#9fb4c8' });
  bridge({ k: 'hangang', t: 'hangang', hw: 15, piers: [-300, -205, -110, -15, 40, 143, 246], tint: '#ffe2b0' });
  bridge({ k: 'banpo', t: 'banpo' });
  bridge({ k: 'jamsil', t: 'girder', hw: 15, gc: '#8fa3b5' });
  bridge({ k: 'jamsilRail', t: 'jamsil_rail', hw: 14, y: 17 });
  bridge({ k: 'olympic', t: 'olympic', hw: 15, free: [[-150, 150]], piers: [-300, -200, 0, 200, 300], tint: '#ffd27a' });
  bridge({ k: 'gwangjin', t: 'girder', gc: '#a9bccb' });
  bridge({ k: 'gangdong', t: 'cable', hw: 15 });
  if (0) { const g = new THREE.BufferGeometry().setFromPoints(HALO.pts); HALO.mat = new THREE.PointsMaterial({ map: texGlow, color: lin('#ffd59a'), size: 5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }); const pt = new THREE.Points(g, HALO.mat); pt.frustumCulled = false; scene.add(pt); }   // 조명 빛 번짐
}
/* 방화대교 남단 진입 고가 + 방화JC 램프 (붉은 거더, 콘크리트 기둥) — r: 다리에서 동쪽 거리, d: 물가에서 안쪽 거리 */
function viaduct(Cpts, hw, two) {
  const pts = []; for (let i = 0; i < Cpts.length - 1; i++) { const a = Cpts[i], b = Cpts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = 0; k < n; k++) { const t = k / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } } pts.push(Cpts[Cpts.length - 1]);
  const W = (r, d, y) => P(BRIDGE_S.banghwa + r, d - 5, y), RD = lin('#e2743a'), RD2 = lin('#c25f2e'), TOPc = lin('#5d6065'), PAR = lin('#d0cbc2'), PIL = lin('#bab5ab');
  const nrm = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dd = b[1] - a[1], l = Math.hypot(dx, dd) || 1; return [-dd / l, dx / l]; };
  const quad = (A, B, Cq, D, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A.toArray(), ...B.toArray(), ...Cq.toArray(), ...A.toArray(), ...Cq.toArray(), ...D.toArray()], 3)); g.computeVertexNormals(); add('flat', BRIDGE_S.banghwa, g, null, col, { jit: .02, ao: .2 }); };
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, d0, y0] = pts[i], [r1, d1, y1] = pts[i + 1], [n0x, n0d] = nrm(i), [n1x, n1d] = nrm(i + 1);
    const L0 = W(r0 - n0x * hw, d0 - n0d * hw, y0), R0 = W(r0 + n0x * hw, d0 + n0d * hw, y0), L1 = W(r1 - n1x * hw, d1 - n1d * hw, y1), R1 = W(r1 + n1x * hw, d1 + n1d * hw, y1);
    const dn = v => v.clone().setY(v.y - 2.6), up = v => v.clone().setY(v.y + 1.1);
    quad(L0, R0, R1, L1, TOPc); quad(dn(L0), dn(L1), dn(R1), dn(R0), RD2); quad(dn(L0), L0, L1, dn(L1), RD); quad(R0, dn(R0), dn(R1), R1, RD); quad(L0, up(L0), up(L1), L1, PAR); quad(up(R0), R0, R1, up(R1), PAR);
    if (i % 8 === 4 && y0 > 4) for (const o of two ? [-hw * .5, hw * .5] : [0]) { const pr = r0 + n0x * o, pd = d0 + n0d * o, s = BRIDGE_S.banghwa + pr, u = pd - 5; if (onLane(s, u, 2) || clearAt(s, u, 2)) continue; const gy = groundY(s, u); add('flat', s, cyl(1.8, 1.5, y0 - 2.6 - gy, 10), M(s, u, gy), PIL, { jit: .03, ao: .2 }); addCircle(s, u, 1.9); }
  }
}

