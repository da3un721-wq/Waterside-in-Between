/* =========================================================
   avatars: one seamless skinned body + rigid head on the head bone, toon shading with outlines
   needs: THREE, lin(), CHAR (parsed GLB parts), rimU / rimIU uniforms
   ========================================================= */
const REGION = { SKIN: 0, SHIRT: 1, SHORTS: 2, SHOE: 3, SOLE: 4, HAIR: 5, SOCK: 6, HP_BAND: 7, HP_CUP: 8, INNER_EAR: 9, MUZZLE: 10, NOSE: 11, TRIM: 12, EAR_FUR: 13, LEG_SKIN: 14, ARM_SKIN: 15, HP_PAD: 16, SHOE_LINE: 17, SHORTS_TRIM: 18 };
const BONES = [
  ['hips', null, [0, .6, 0]], ['spine', 'hips', [0, .74, 0]], ['chest', 'spine', [0, .875, 0]], ['neck', 'chest', [0, 1.0, 0]], ['head', 'neck', [0, 1.11, 0]],
  ['armL', 'chest', [-.1, .955, 0]], ['foreL', 'armL', [-.175, .76, 0]], ['handL', 'foreL', [-.212, .61, 0]],
  ['armR', 'chest', [.1, .955, 0]], ['foreR', 'armR', [.175, .76, 0]], ['handR', 'foreR', [.212, .61, 0]],
  ['legL', 'hips', [-.074, .56, 0]], ['shinL', 'legL', [-.074, .3, 0]], ['footL', 'shinL', [-.074, .115, 0]],
  ['legR', 'hips', [.074, .56, 0]], ['shinR', 'legR', [.074, .3, 0]], ['footR', 'shinR', [.074, .115, 0]]
];
const BONE_IDX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const BONE_END = { hips: [0, .74, 0], spine: [0, .875, 0], chest: [0, .97, 0], neck: [0, 1.11, 0], head: [0, 1.4, 0],
  armL: [-.175, .76, 0], foreL: [-.212, .61, 0], handL: [-.228, .478, 0], armR: [.175, .76, 0], foreR: [.212, .61, 0], handR: [.228, .478, 0],
  legL: [-.074, .3, 0], shinL: [-.074, .115, 0], footL: [-.076, .03, .19], legR: [.074, .3, 0], shinR: [.074, .115, 0], footR: [.076, .03, .19] };
const PART_BONES = [
  ['hips', 'spine', 'chest', 'neck', 'armL', 'armR', 'legL', 'legR'],
  ['chest', 'armL', 'foreL', 'handL'], ['chest', 'armR', 'foreR', 'handR'],
  ['hips', 'legL', 'shinL', 'footL'], ['hips', 'legR', 'shinR', 'footR']
];
function segDist(px, py, pz, a, b) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * abx + (py - a[1]) * aby + (pz - a[2]) * abz) / (abx * abx + aby * aby + abz * abz)));
  const dx = a[0] + abx * t - px, dy = a[1] + aby * t - py, dz = a[2] + abz * t - pz; return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
function prepareBody(g) {
  const pos = g.attributes.position, part = g.attributes._part, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const names = PART_BONES[Math.round(part.getX(i))] || PART_BONES[0];
    const ws = names.map(nm => [BONE_IDX[nm], Math.pow(1 / (segDist(x, y, z, BONES[BONE_IDX[nm]][2], BONE_END[nm]) + .012), 5)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const tot = ws.reduce((s, w) => s + w[1], 0);
    ws.forEach((w, k) => { si[i * 4 + k] = w[0]; sw[i * 4 + k] = w[1] / tot; });
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.computeBoundingSphere();
  return g;
}

const toonGrad = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.LuminanceFormat);
toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.generateMipmaps = false; toonGrad.needsUpdate = true;
function rimHook(mat, key) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.rimCol = rimU; sh.uniforms.rimI = rimIU;
    sh.fragmentShader = 'uniform vec3 rimCol;\nuniform float rimI;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'float rimF = pow(1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0), 3.0); gl_FragColor.rgb += rimCol * rimF * rimI * 0.6;\n#include <tonemapping_fragment>');
  };
  mat.customProgramCacheKey = () => key;
}
const avBodyMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad, skinning: true }); rimHook(avBodyMat, 'av-body');
const avHeadMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad }); rimHook(avHeadMat, 'av-head');
const OUTLINE = { value: .0075 };
function outlineMat(skinned) {
  const m = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: lin('#3a2622'), side: THREE.BackSide, skinning: skinned });
  m.onBeforeCompile = sh => { sh.uniforms.uOut = OUTLINE; sh.vertexShader = 'uniform float uOut;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed += normalize(objectNormal) * uOut;'); };
  m.customProgramCacheKey = () => 'outline-' + skinned; return m;
}
const avOutlineBody = outlineMat(true), avOutlineHead = outlineMat(false);

function drawFace(g, kind, W, H) {
  g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
  const ink = '#2b211f';
  const blush = y => { g.fillStyle = 'rgba(244,138,128,.7)'; for (const x of [96, 404]) { g.beginPath(); g.ellipse(x, y, 34, 19, 0, 0, 7); g.fill(); } };
  if (kind === 'human') {
    blush(238);
    g.fillStyle = ink; for (const x of [163, 337]) { g.beginPath(); g.ellipse(x, 184, 13, 20, 0, 0, 7); g.fill(); }
    g.strokeStyle = ink; g.lineWidth = 7; for (const x of [160, 340]) { g.beginPath(); g.moveTo(x - 13, 118); g.lineTo(x + 13, 118); g.stroke(); }
    g.strokeStyle = '#c47d68'; g.lineWidth = 5; g.beginPath(); g.arc(250, 214, 7, 0, 7); g.stroke();
    g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.arc(250, 244, 15, .25, Math.PI - .25); g.stroke();
  } else if (kind === 'cat') {
    blush(236);
    g.strokeStyle = ink; g.lineWidth = 8;
    for (const [x, d] of [[160, 1], [340, -1]]) { g.beginPath(); g.moveTo(x - 20, 182 - d * 3); g.lineTo(x + 20, 182 + d * 3); g.stroke(); }
    g.fillStyle = '#e48a8c'; g.beginPath(); g.moveTo(238, 214); g.lineTo(262, 214); g.lineTo(250, 226); g.closePath(); g.fill();
    g.lineWidth = 6; g.beginPath(); g.moveTo(250, 226); g.lineTo(250, 233); g.quadraticCurveTo(240, 247, 230, 236); g.moveTo(250, 233); g.quadraticCurveTo(260, 247, 270, 236); g.stroke();
  } else {
    blush(236);
    g.strokeStyle = ink; g.lineWidth = 8;
    for (const x of [160, 340]) { g.beginPath(); g.moveTo(x - 17, 190); g.quadraticCurveTo(x, 166, x + 17, 190); g.stroke(); }
    g.lineWidth = 7; for (const x of [158, 342]) { g.beginPath(); g.moveTo(x - 12, 128); g.lineTo(x + 12, 128); g.stroke(); }
  }
}
const faceMats = {};
for (const k of ['human', 'cat', 'dog']) {
  const c = document.createElement('canvas'); c.width = 500; c.height = 400; drawFace(c.getContext('2d'), k, 500, 400);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.flipY = false;
  faceMats[k] = new THREE.MeshToonMaterial({ map: t, transparent: true, gradientMap: toonGrad, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
}

function regionColors(sp) {
  const c = h => lin(h); const skin = c(sp.skin), top = c(sp.top), bot = c(sp.bottom);
  const map = {};
  map[REGION.SKIN] = skin; map[REGION.SHIRT] = top; map[REGION.SHORTS] = bot; map[REGION.SHOE] = c(sp.shoe); map[REGION.SOLE] = c('#f3eee4');
  map[REGION.HAIR] = c(sp.hair || '#5a3a2a'); map[REGION.SOCK] = c(sp.sock || '#f3eee4'); map[REGION.HP_BAND] = c('#b9bec4'); map[REGION.HP_CUP] = c(sp.hp || '#e8735a');
  map[REGION.INNER_EAR] = sp.species === 'human' ? skin.clone().multiply(c('#efb8a8')) : c('#f2b4b0');
  map[REGION.MUZZLE] = c('#f7efe4'); map[REGION.NOSE] = c('#2a2422'); map[REGION.TRIM] = top.clone().multiplyScalar(.8);
  map[REGION.EAR_FUR] = c(sp.ear || '#8a6a4a'); map[REGION.LEG_SKIN] = sp.pants === 'long' ? bot : skin; map[REGION.ARM_SKIN] = sp.sleeves === 'long' ? top : skin;
  map[REGION.HP_PAD] = c('#3a3f45'); map[REGION.SHOE_LINE] = c(sp.shoeLine || '#f3eee4'); map[REGION.SHORTS_TRIM] = bot.clone().multiplyScalar(.78);
  return map;
}
function withColors(g, map) {
  const ng = new THREE.BufferGeometry();
  for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]);
  if (g.index) ng.setIndex(g.index);
  const reg = g.attributes._region, col = new Float32Array(reg.count * 3);
  for (let i = 0; i < reg.count; i++) { const cc = map[Math.round(reg.getX(i))] || map[0]; col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); ng.boundingSphere = g.boundingSphere; return ng;
}
const HEAD_PIVOT = new THREE.Vector3(0, 1.11, 0);
/* 숏컷 바가지 머리: 머리 위에 따로 씌운 두툼한 로우폴리 껍데기 + 앞머리 세 갈래 (뽑혀 나온 가시 머리 대신) */
let HAIR_BOWL = null;
function hairBowl() {   // 숏컷: 정수리부터 덮는 두툼한 껍데기, 앞머리 세 갈래, 옆은 귀 위, 뒤는 목덜미까지 살짝 (중성적인 여자 숏컷)
  if (HAIR_BOWL) return HAIR_BOWL;
  const C = [0, 1.375, -.01], RX = .268 * 1.14, RY = .265 * 1.1, RZ = .243 * 1.17, NA = 28, NR = 6, pos = [];
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hem = az => { const a = Math.abs(az);   // 앞(0) → 옆 → 뒤(π)
    let y = 1.475 - .14 * sm(.8, 1.3, a) - .2 * sm(1.75, 2.7, a);   // 뒤: 목덜미까지 내려옴 (귀여운 여자 숏컷)
    if (a < 1.0) for (const c of [-.44, 0, .44]) y -= .085 * Math.max(0, 1 - Math.abs(az - c) / .2);   // 앞머리 세 갈래 끝
    return y; };
  const P_ = (az, t) => { const yh = hem(az), ch = Math.min(1, Math.max(-1, (yh - C[1]) / RY)), th = Math.acos(ch) * t, a = Math.abs(az);
    const puff = 1 + .07 * t * t + .05 * sm(.75, 1, t) * sm(1.8, 2.8, a);   // 아래로 갈수록 동그랗게, 뒷머리 끝은 살짝 뻗침
    const yy = C[1] + Math.cos(th) * RY * (t < .01 ? 1.04 : 1);
    return [C[0] + Math.sin(th) * Math.sin(az) * RX * puff, Math.max(yy, yh - .01), C[2] + Math.sin(th) * Math.cos(az) * RZ * puff]; };
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < NA; i++) { const a0 = -Math.PI + i / NA * 2 * Math.PI, a1 = -Math.PI + (i + 1) / NA * 2 * Math.PI;
    for (let r = 0; r < NR; r++) { const t0 = r / NR, t1 = (r + 1) / NR, p00 = P_(a0, t0), p10 = P_(a1, t0), p01 = P_(a0, t1), p11 = P_(a1, t1);
      if (r === 0) tri(p00, p11, p01); else { tri(p00, p11, p01); tri(p00, p10, p11); } }
    const e0 = P_(a0, 1), e1 = P_(a1, 1), in_ = p => [C[0] + (p[0] - C[0]) * .86, p[1] + .035, C[2] + (p[2] - C[2]) * .86], i0 = in_(e0), i1 = in_(e1);
    tri(e0, i1, e1); tri(e0, i0, i1); }   // 끝단 두께 (안쪽으로 접어 넣은 면)
  // 옆머리 (귀 앞으로 내려온 가닥) · 꽁지머리 (뒤통수 아래 짧게 묶은 것): 끝이 뾰족한 로우폴리 덩어리
  const wedge = (top, bot, w, d, rot) => { const [tx, ty, tz] = top, [bx, by, bz] = bot, c = Math.cos(rot), sn = Math.sin(rot);
    const ring = (x, y, z, k) => [[x - w * k * c, y, z + w * k * sn], [x + d * k * sn, y, z + d * k * c], [x + w * k * c, y, z - w * k * sn], [x - d * k * sn * .6, y, z - d * k * c * .6]];
    const A = ring(tx, ty, tz, 1), Mi = ring((tx + bx) / 2, (ty + by) / 2, (tz + bz) / 2, .8), tip = [bx, by, bz];
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; tri(A[k], Mi[k], Mi[k2]); tri(A[k], Mi[k2], A[k2]); tri(Mi[k], tip, Mi[k2]); } };
  for (const sd of [-1, 1]) wedge([sd * .265, 1.39, .075], [sd * .255, 1.2, .1], .045, .03, sd * 1.35);   // 옆머리
  wedge([0, 1.25, -.24], [0, 1.15, -.3], .05, .035, Math.PI);   // 꽁지머리
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g = THREE.BufferGeometryUtils.mergeVertices(g, 1e-4); g.computeVertexNormals();   // 이음매 없이 하나로 붙여서 빗금(틈) 없음, 외곽선도 끊기지 않음
  const n = g.attributes.position.count; g.setAttribute('_region', new THREE.Float32BufferAttribute(new Array(n).fill(REGION.HAIR), 1));
  return HAIR_BOWL = g; }
/* 헤드셋: 머리 중심 기준으로 더 크게 */
let HP_BIG = null;
function bigHeadphones() { if (HP_BIG) return HP_BIG; const g = CHAR.headphones.clone(); g.translate(0, -1.375, .01); g.scale(1.22, 1.2, 1.3);
  const P = g.attributes.position, R_ = g.attributes._region;   // 밴드는 바가지 머리 바깥으로 띄움 (머리카락이 밴드를 뚫고 나오지 않게)
  for (let i = 0; i < P.count; i++) if (Math.round(R_.getX(i)) === REGION.HP_BAND) { const x = P.getX(i), y = P.getY(i), l = Math.hypot(x, y) || 1; P.setXYZ(i, x + x / l * .03, y + y / l * .045, P.getZ(i)); }
  g.translate(0, 1.375, -.01); g.computeVertexNormals(); return HP_BIG = g; }
function headGeometry(sp, map) {
  const names = ['head_base'];
  if (sp.species === 'human') names.push('ears_human', 'hair_' + (sp.hairStyle || 'short'));
  else names.push(sp.species === 'cat' ? 'ears_cat' : 'ears_dog');
  if (sp.hp) names.push('headphones');
  const parts = names.map(n => { const g = n === 'hair_short' ? hairBowl() : n === 'headphones' ? bigHeadphones() : CHAR[n]; const ng = new THREE.BufferGeometry(); ng.setAttribute('position', g.attributes.position); ng.setAttribute('normal', g.attributes.normal); ng.setAttribute('_region', g.attributes._region); ng.setIndex(g.index); return withColors(ng, map); });
  const merged = THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
  merged.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y, -HEAD_PIVOT.z); merged.computeBoundingSphere(); return merged;
}
let faceGeo = null;
function buildAvatarRig(sp, root) {
  const map = regionColors(sp);
  const bones = BONES.map(([name, , p]) => { const b = new THREE.Bone(); b.name = name; return b; });
  BONES.forEach(([name, parent, p], i) => {
    if (parent) { const pp = BONES[BONE_IDX[parent]][2]; bones[BONE_IDX[parent]].add(bones[i]); bones[i].position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]); }
    else bones[i].position.set(...p);
    bones[i].userData.rest = bones[i].position.clone();
  });
  const bodyGeo = withColors(CHAR.body, map);
  const body = new THREE.SkinnedMesh(bodyGeo, avBodyMat); body.castShadow = true; body.frustumCulled = false;
  body.add(bones[0]); root.add(body); root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones); body.bind(skeleton);
  const outline = new THREE.SkinnedMesh(bodyGeo, avOutlineBody); outline.frustumCulled = false; root.add(outline); outline.bind(skeleton, body.bindMatrix);
  const headBone = bones[BONE_IDX.head];
  const hg = headGeometry(sp, map);
  const head = new THREE.Mesh(hg, avHeadMat); head.castShadow = true; headBone.add(head);
  const hgOut = sp.hp ? headGeometry(Object.assign({}, sp, { hp: null }), map) : hg; headBone.add(new THREE.Mesh(hgOut, avOutlineHead));   // 외곽선은 헤드셋 빼고 (얇은 밴드를 덮어 머리색처럼 보이던 문제)
  if (!faceGeo) { faceGeo = CHAR.face.clone(); faceGeo.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y, -HEAD_PIVOT.z); }
  headBone.add(new THREE.Mesh(faceGeo, faceMats[sp.species]));
  const B = Object.fromEntries(bones.map(b => [b.name, b]));
  return { body, outline, head, B, bodyGeo, headGeo: hg };
}
function disposeRig(rig) { rig.bodyGeo.dispose(); rig.headGeo.dispose(); }

