/* =========================================================
   3. materials & batching
   ========================================================= */
const timeU = { value: 0 }, windU = { value: 1 }, playerU = { value: V3(0, 0, 0) };
const rimU = { value: new THREE.Color(1, 1, 1) }, rimIU = { value: .4 };
function sway(mat, grass) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = timeU; sh.uniforms.uWind = windU; sh.uniforms.uPlayer = playerU;
    sh.vertexShader = 'attribute float aSway;\nuniform float uTime;\nuniform float uWind;\nuniform vec3 uPlayer;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = position.x*0.21 + position.z*0.17;
        float w = sin(uTime*1.6+ph)*0.55 + sin(uTime*2.7+ph*1.9)*0.22 + sin(uTime*0.55+ph*0.31)*0.6;
        transformed.x += w*aSway*uWind*0.55; transformed.z += cos(uTime*1.2+ph*1.3)*aSway*uWind*0.3;
        ${grass ? 'vec2 dp = position.xz - uPlayer.xz; float dl = length(dp); float push = (1.0-smoothstep(0.15,1.15,dl))*aSway*step(abs(position.y-uPlayer.y),1.5); transformed.xz += dp/(dl+0.001)*push*0.5; transformed.y -= push*0.28;' : ''}
      }`);
    if (grass) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 geometryNormal = normal;');
  };
  mat.customProgramCacheKey = () => grass ? 'sway-grass' : 'sway-leaf';
}
const matFlat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, metalness: 0, side: THREE.DoubleSide });
const matGround = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 });
const matLeaf = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85, metalness: 0 }); sway(matLeaf, false);
const matGrass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }); sway(matGrass, true);
const matLamp = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: lin('#ffcf8f'), emissiveIntensity: 1, roughness: .6 });
/* 불빛은 안개에 덜 묻히게: 밤에는 멀리 있는 다리 불빛도 꺼진 듯 사라지지 않음 (LITFOG: 1 = 보통 안개, 작을수록 덜 묻힘) */
const LITFOG = { value: 1 };
function liteFog(sh) { sh.uniforms.uLitFog = LITFOG; sh.fragmentShader = 'uniform float uLitFog;\n' + sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor )', 'fogColor, fogFactor * uLitFog )')); }
const matVLit = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); matVLit.onBeforeCompile = liteFog; matVLit.customProgramCacheKey = () => 'litfog-b';   // 스스로 빛나는 면 (나들목 통로 벽 · 천장)
const matNeon = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); matNeon.onBeforeCompile = liteFog; matNeon.customProgramCacheKey = () => 'litfog-b';   // 다리 LED 띠 · 거더 조명
/* 가로등 빛: 바닥에 판을 까는 대신 길 · 잔디 · 벽 모든 면에 가까운 가로등 빛을 직접 더함 (자전거길에서 끊기지 않음) */
const NLAMP = MOBILE ? 12 : 20;
const LAMPU = { uL: { value: Array.from({ length: NLAMP }, () => new THREE.Vector4(0, -1e5, 0, 1)) }, uLC: { value: lin('#ffd9ae') }, uLK: { value: 0 } };
function lampLit(mat) { const old = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : 'std';
  mat.onBeforeCompile = (sh, r) => { if (old) old(sh, r); sh.uniforms.uL = LAMPU.uL; sh.uniforms.uLC = LAMPU.uLC; sh.uniforms.uLK = LAMPU.uLK;
    sh.vertexShader = 'varying vec3 vLW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vLW;\nuniform vec4 uL[' + NLAMP + '];\nuniform vec3 uLC;\nuniform float uLK;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (uLK > 0.001) { float acc = 0.0; for (int i = 0; i < ${NLAMP}; i++) { vec4 L = uL[i]; vec2 d = vLW.xz - L.xz; float r2 = dot(d, d) / (L.w * L.w); float dy = vLW.y - L.y;
        acc += 0.45 * max(0.0, exp(-2.4 * r2) - 0.09) * smoothstep(-3.0, -0.5, dy) * smoothstep(9.0, 4.0, dy); }
        reflectedLight.directDiffuse += diffuseColor.rgb * uLC * (1.0 - exp(-1.6 * acc)) * uLK; }`); };
  mat.customProgramCacheKey = () => key + '-lamp'; }
const matBLamp = matLamp.clone(); matBLamp.onBeforeCompile = liteFog; matBLamp.customProgramCacheKey = () => 'litfog';
lampLit(matGround); lampLit(matFlat); lampLit(matGrass);
const matLed = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: lin('#ffffff'), emissiveIntensity: 0, roughness: .6 });
const matArch = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: lin('#ff5a3c'), emissiveIntensity: 0, roughness: .5 });
const matAvi = new THREE.MeshBasicMaterial({ color: lin('#ff2a1a') });

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
/* apartment facade: balconies on every floor (8 x 8 cells, a cell is 3.2 wide and 3 tall) */
const texApt = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) {
    const y = r * 64;
    g.fillStyle = '#efe7d6'; for (let c = 0; c < 8; c++) g.fillRect(c * 64 + 7, y + 10, 50, 30);   // 창: 아이보리
    g.fillStyle = 'rgba(255,255,255,.45)'; for (let c = 0; c < 8; c++) g.fillRect(c * 64 + 7, y + 10, 50, 5);
    g.fillStyle = '#e9e4dc'; g.fillRect(0, y + 40, w, 18);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y + 57, w, 4);
    g.fillStyle = 'rgba(150,140,110,.35)'; for (let x = 0; x < w; x += 8) g.fillRect(x, y + 41, 2, 14);
  }
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let c = 0; c <= 8; c += 2) g.fillRect(c * 64 - 2, 0, 4, h);
}, true);
const texAptLit = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (R() < .52) { g.fillStyle = R() < .5 ? '#fff0d8' : '#f6e9cf'; g.fillRect(c * 64 + 7, r * 64 + 10, 50, 30); }   // 밤 창빛도 아이보리
}, true);
/* curtain wall: 4 x 4 cells of 4 units */
const texGlass = canvasTex(256, 256, (g, w, h) => {   // 아이보리 커튼월: 밝은 패널 + 옅은 층 띠 + 가는 멀리언
  for (let c = 0; c < 8; c++) { const k = .98 + Math.random() * .03; g.fillStyle = `rgb(${Math.min(255, 246 * k) | 0},${Math.min(255, 240 * k) | 0},${Math.min(255, 226 * k) | 0})`; g.fillRect(c * 32, 0, 32, h); }   // 아이보리 유리
  g.fillStyle = 'rgba(170,155,110,.2)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 6);
  g.fillStyle = 'rgba(160,148,110,.18)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; for (let y = 8; y < h; y += 64) g.fillRect(0, y, w, 18);
}, true);
const texGlassLit = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) if (R() < .45) { g.fillStyle = R() < .5 ? '#fff0d8' : '#f6e9cf'; g.fillRect(c * 32 + 3, r * 64 + 8, 28, 54); }
}, true);
const tex63 = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#fff3d6'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,80,20,.35)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 3);
  g.fillStyle = 'rgba(120,80,20,.15)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
}, true);
const matApt = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88, map: texApt, emissive: lin('#ffffff'), emissiveMap: texAptLit, emissiveIntensity: 0 });
const matGlass = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .55, metalness: .05, map: texGlass, emissive: lin('#ffffff'), emissiveMap: texGlassLit, emissiveIntensity: 0 });
const mat63 = new THREE.MeshStandardMaterial({ color: lin('#e3b55c'), map: tex63, roughness: .3, metalness: .3, emissive: lin('#ffb347'), emissiveIntensity: .3, flatShading: true });
envUsers.push(matGlass, mat63);

/* 동그란 빛 · 그림자 텍스처: 캔버스 그라데이션은 아이폰에서 투명한 가장자리에 색 점(디더링)이 생겨서 직접 계산 */
function radTex(n, stops, v) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x + .5 - n / 2, y + .5 - n / 2) / (n / 2)); let a = 0;
    for (let k = 0; k < stops.length - 1; k++) { const [t0, a0] = stops[k], [t1, a1] = stops[k + 1]; if (r >= t0 && r <= t1) { a = a0 + (a1 - a0) * (r - t0) / (t1 - t0); break; } }
    const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.round(a * 255); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
const texGlow = radTex(128, [[0, 1], [.35, .45], [1, 0]], 255);
const texBlob = radTex(64, [[0, .5], [.6, .22], [1, 0]], 0);
const KO_FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
function signTex(w, h, bg, fg, text, size, sub) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${size}px ${KO_FONT}`;
    g.fillText(text, w / 2, sub ? h * .42 : h / 2 + 2);
    if (sub) { g.font = `500 ${Math.round(size * .42)}px ${KO_FONT}`; g.globalAlpha = .8; g.fillText(sub, w / 2, h * .78); g.globalAlpha = 1; }
  });
}

const CH = 120, CULL = [];   // 멀리 있는 작은 것들은 그리지 않음 (거리 컬링)
const batches = {};
function bucket(key, s) { const k = Math.floor((s + 1200) / CH); const bk = batches[key] || (batches[key] = {}); return bk[k] || (bk[k] = { p: [], c: [], w: [], n: [], uv: [] }); }
const _a = V3(), _b = V3(), _c = V3(), _n = V3(), _t1 = V3(), _t2 = V3();
function add(key, s, geo, mat4, color, o) {
  o = o || {};
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (mat4) g.applyMatrix4(mat4);
  const a = g.attributes.position.array, uvA = o.uv && g.attributes.uv ? g.attributes.uv.array : null, b = bucket(key, s);
  const jit = o.jit ?? .06, ao = o.ao ?? .3;
  for (let i = 0, f = 0; i < a.length; i += 9, f++) {
    _a.set(a[i], a[i + 1], a[i + 2]); _b.set(a[i + 3], a[i + 4], a[i + 5]); _c.set(a[i + 6], a[i + 7], a[i + 8]);
    _n.crossVectors(_t1.subVectors(_b, _a), _t2.subVectors(_c, _a)).normalize();
    const cy = (a[i + 1] + a[i + 4] + a[i + 7]) / 3;
    const base = typeof color === 'function' ? color(cy, _n.y, f) : color;
    let k = 1 + (R() - .5) * 2 * jit;
    if (_n.y < -.15) k *= 1 - ao * Math.min(1, -_n.y);
    if (o.aoBase !== undefined) k *= lerp(1 - (o.aoAmt ?? .35), 1, clamp((cy - o.aoBase) / (o.aoH || 1), 0, 1));
    for (let v = 0; v < 3; v++) {
      const vy = a[i + v * 3 + 1];
      b.p.push(a[i + v * 3], vy, a[i + v * 3 + 2]); b.c.push(base.r * k, base.g * k, base.b * k);
      if (o.sway !== undefined) b.w.push(o.sway * clamp((vy - o.swayBase) / (o.swayH || 1), 0, 1.6));
      if (uvA) { const ui = (f * 3 + v) * 2; b.uv.push(uvA[ui], uvA[ui + 1]); }
    }
  }
  g.dispose();
}
function finalize(key, mat, opt) {
  const out = [];
  for (const k in batches[key] || {}) {
    const b = batches[key][k]; if (!b.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    if (opt.sway) g.setAttribute('aSway', new THREE.Float32BufferAttribute(b.w.length ? b.w : new Array(b.p.length / 3).fill(0), 1));
    if (b.n.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); else g.computeVertexNormals();
    if (b.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = !!opt.cast; m.receiveShadow = opt.receive !== false; if (opt.noCull) m.frustumCulled = false; scene.add(m); out.push(m);
    if (['flat', 'leaf', 'grass', 'lamp', 'led'].includes(key)) CULL.push({ m, c: g.boundingSphere.center.clone(), r: g.boundingSphere.radius, far: key === 'grass' ? (MOBILE ? 90 : 220) : (MOBILE ? 380 : 1100) });
  }
  delete batches[key];
  return out;
}

/* geometry helpers */
const blobCache = {};
function blob(seed, detail) {
  const key = seed + '_' + detail; if (blobCache[key]) return blobCache[key];
  const g = new THREE.IcosahedronGeometry(1, detail); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + .17 * Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 + seed * 1.3) + .09 * Math.sin(z * 5.3 + seed * 2.1) + .05 * Math.cos((x + y) * 7 + seed);
    p.setXYZ(i, x * k, y * k * (y < 0 ? .82 : 1), z * k);
  }
  blobCache[key] = g; return g;
}
function cyl(r0, r1, h, seg) { const g = new THREE.CylinderGeometry(r1, r0, h, seg || 6, 1); g.translate(0, h / 2, 0); return g; }
function box(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; }
function tubeM(a, b) { const d = _t1.subVectors(b, a); const len = d.length(); _q.setFromUnitVectors(Y, d.clone().normalize()); return { m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), _q, ONE), len }; }
function tube(a, b, r, seg) { const t = tubeM(a, b); const g = new THREE.CylinderGeometry(r, r, t.len, seg || 5); g.applyMatrix4(t.m); return g; }
function ribbonGeo(s0, s1, step, uA, uB, yA, yB, uvS) {
  const n = Math.ceil((s1 - s0) / step) + 1, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  const pa = V3(), pb = V3();
  for (let i = 0; i < n; i++) {
    const s = Math.min(s0 + i * step, s1); P(s, uA(s), yA(s), pa); P(s, uB(s), yB(s), pb);
    pos.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6); const us = s / (uvS || 4); uv.set([us, 0, us, 1], i * 4);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const K = v => () => v;
function vcol(geo, colorOrFn) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = typeof colorOrFn === 'function' ? colorOrFn(p.getX(i), p.getY(i), p.getZ(i)) : colorOrFn; arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g;
}
function addVC(key, s, g) {
  const ng = g.index ? g.toNonIndexed() : g; const p = ng.attributes.position.array, c = ng.attributes.color.array, b = bucket(key, s);
  for (let i = 0; i < p.length; i++) b.p.push(p[i]); for (let i = 0; i < c.length; i++) b.c.push(c[i]);
}
/* chamfered prism (footprint w along local x, d along local z), base at y0, height h. uv in world units / cell */
function prism(w, d, h, ch, y0, cellW, cellH) {
  const sh = new THREE.Shape(), x = w / 2, z = d / 2, c = Math.min(ch, x * .45, z * .45);
  sh.moveTo(-x + c, -z); sh.lineTo(x - c, -z); sh.lineTo(x, -z + c); sh.lineTo(x, z - c); sh.lineTo(x - c, z); sh.lineTo(-x + c, z); sh.lineTo(-x, z - c); sh.lineTo(-x, -z + c); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, steps: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 || 0, 0);
  const nrm = g.attributes.normal, uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(nrm.getY(i)) > .5) uv.setXY(i, .01, .01);
    else { const ax = Math.abs(nrm.getX(i)) > Math.abs(nrm.getZ(i)); uv.setXY(i, (ax ? pos.getZ(i) : pos.getX(i)) / (cellW || 25.6), (pos.getY(i) - (y0 || 0)) / (cellH || 24)); }
  }
  return g;
}

