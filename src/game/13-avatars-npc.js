/* =========================================================
   10. avatars in the world, NPCs, player
   ========================================================= */
const CHAR = {};
const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .7 });
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const blobMat = new THREE.MeshBasicMaterial({ map: texBlob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
function skateGeo(col) {
  return THREE.BufferGeometryUtils.mergeBufferGeometries([vcol(new THREE.BoxGeometry(.17, .05, .34).translate(0, 0, .04), lin(col || '#e9634e')), vcol(new THREE.BoxGeometry(.05, .04, .32).translate(0, -.04, .04), C.dark),
    ...[-.1, -.02, .06, .14].map(z => vcol(new THREE.CylinderGeometry(.035, .035, .045, 8).rotateZ(Math.PI / 2).translate(0, -.065, z), lin('#f2f2f2')))]);
}
const SKATE = skateGeo();
function makeAvatar(sp) {   // 새 캐릭터 (01b-character.js). 옷 · 머리 · 헤드셋은 아직 없음
  const root = new THREE.Group(), species = NC.data[sp.species] ? sp.species : 'human';
  const rig = ncBuildRig(species, root);
  const bk = ncBike(species, sp.bike); bk.g.visible = false; root.add(bk.g);
  const skates = ncSkates(species, rig.B, sp.skateCol);
  const shadow = new THREE.Mesh(blobGeo, blobMat); shadow.scale.setScalar(.9); shadow.renderOrder = 1; root.add(shadow);
  return { root, rig, bike: bk.g, wheels: bk.wheels, pedals: bk.pedals, skates, shadow, sp, phase: R() * 6, seed: R() * 10 };
}
function disposeAvatar(av) { }   // 모양 · 재질은 종별로 공유
const dmp = (c, t, k) => c + (t - c) * k;
function animAv(av, st, dt, t) {
  const B = av.rig.B, k = 1 - Math.exp(-12 * dt), sp = st.speed, m = st.mode;
  av.phase += dt * (m === 'bike' ? sp * 2.0 : m === 'skate' ? (sp > .4 ? 2.3 : 0) : sp * (sp > 6.5 ? 1.75 : 2.3));
  const c = av.phase;
  let lx = [0, 0], lz = [0, 0], kn = [0, 0], ax = [0, 0], az = [0, 0], el = [-.12, -.12], lean = 0, by = 0, lift = 0, hr = 0, hx = 0;
  if (st.lie) { lx = [0, 0]; lz = [-.07, .07]; kn = [.04, .04]; ax = [-.1, -.1]; az = [-.28, .28]; el = [-.1, -.1]; by = -.47; hr = Math.sin(t * .2 + av.seed) * .15; }   // 대자로 뻗기 (엉덩이를 바닥 높이로)
  else if (st.sit) {
    const h = st.sitH ?? .44, chair = h >= .25;   // 의자 · 계단: 허벅지 수평 + 무릎 90도, 아주 낮은 단: 다리 뻗고
    lx = [-1.52, -1.52]; kn = chair ? [1.5, 1.5] : [.35, .35]; ax = [-.35, -.35]; el = [-.75, -.75]; az = [-.1, .1]; by = chair ? -clamp(.6 - h - .14, 0, .5) : -(.6 - h - .1);   // 엉덩이가 좌판 위에 오도록
    { const sd = av.seed, g = Math.max(0, Math.sin(t * .55 + sd * 3.1)), talk = (sd * 7) % 3 < 1.2;   // 앉은 사람: 두리번 · 끄덕 · 손짓 · 다리 흔들기
      hr = Math.sin(t * .23 + sd) * .5 + Math.sin(t * .9 + sd * 2) * .07; hx = .06 + Math.sin(t * .37 + sd) * .07 + (talk ? Math.max(0, Math.sin(t * 2.3 + sd)) * .06 : 0); lean = .05 * Math.sin(t * .29 + sd);
      if (talk) { ax[1] = -.4 - .95 * g * g; el[1] = -.75 - .55 * g; az[1] = .1 + .15 * g; } else if ((sd * 13) % 2 < 1) { ax = [-.9, -.9]; el = [-1.25, -1.25]; az = [.35, -.35]; }
      if (chair) { kn = [1.45 + .16 * Math.sin(t * 1.25 + sd), 1.45 + .16 * Math.sin(t * 1.25 + sd + 1.7)]; } }
    hr = Math.sin(t * .25 + av.seed) * .3; hx = .08 + Math.sin(t * .4 + av.seed) * .05;
  } else if (st.air) { lx = [-.75, .3]; kn = [1.0, .45]; ax = [-2.4, -2.4]; az = [-.35, .35]; el = [-.3, -.3]; }
  else if (m === 'bike') { lx = [-1.15 + Math.sin(c) * .45, -1.15 - Math.sin(c) * .45]; kn = [1.25 - Math.sin(c) * .4, 1.25 + Math.sin(c) * .4]; ax = [-1.0, -1.0]; el = [-.35, -.35]; az = [-.1, .1]; lean = .3; by = .33; }
  else if (m === 'skate') {
    lift = .07; const a = clamp(sp / 5, 0, 1);
    if (sp > .4) { lz = [-Math.max(0, Math.sin(c)) * .42 * a, Math.max(0, -Math.sin(c)) * .42 * a]; lx = [Math.sin(c) * .2 * a - .15, -Math.sin(c) * .2 * a - .15]; ax = [Math.sin(c) * .7 * a, -Math.sin(c) * .7 * a]; az = [-.5, .5]; }
    kn = [.3, .3]; lean = .14 + .2 * a; by = -.04;
  } else {
    const a = clamp(sp / 2.8, 0, 1), run = sp > 6.5; const amp = run ? .95 : a * .6;
    lx = [Math.sin(c) * amp, -Math.sin(c) * amp]; kn = [Math.max(0, Math.sin(c + 1.7)) * amp * (run ? 1.5 : 1.1), Math.max(0, Math.sin(c + 1.7 + Math.PI)) * amp * (run ? 1.5 : 1.1)];
    ax = [-Math.sin(c) * amp * .85, Math.sin(c) * amp * .85]; el = [-.15 - amp * .3, -.15 - amp * .3];
    if (run) { ax = [ax[0] - .25, ax[1] - .25]; el = [-1.2, -1.2]; az = [-.12, .12]; }
    by = (Math.abs(Math.cos(c)) - 1) * .03 * a; lean = run ? .22 : a * .05;
    if (sp < .1) { by = Math.sin(t * 2.1 + av.seed) * .006; hr = Math.sin(t * .33 + av.seed) * .3; ax = [.02, .02]; el = [-.08, -.08]; }
    hx = run ? .05 : Math.sin(c * 2) * .03 * a;
  }
  if (st.guitar) { ax = [-1.05, -.55]; el = [-1.2, -1.35 + .22 * Math.sin(t * 9.5)]; az = [-.55, .35 + .08 * Math.sin(t * 9.5)]; hx = .18 + .04 * Math.sin(t * 2.4); hr = Math.sin(t * 1.2) * .12; }   // 같은 리듬으로 계속 치기
  if (st.hold && !st.lie) { const e = st.eat ? 1 : 0;
    if (st.two) { const w = Math.sin(t * 5) * .12 * e; ax = [-.75 - .45 * e + w, -.75 - .45 * e + w]; el = [-1.15 - .55 * e, -1.15 - .55 * e]; az = [.42, -.42]; hx = .12 * e + .06 * e * Math.sin(t * 5); }
    else if (e) { ax[1] = -1.35 + .22 * Math.sin(t * 5); el[1] = -2.05; az[1] = .25; hx = .1 + .05 * Math.sin(t * 5); } else { ax[1] = -.6; el[1] = -1.2; az[1] = .12; } }
  const ride = (m === 'bike' || m === 'skate') && !st.sit && !st.lie && !st.air;
  if (st.lie) by = -.27; else if (st.sit) by = ((st.sitH ?? .44) + .07) / NC.scale - B.hips.userData.rest.y;   // 새 캐릭터 기준: 누우면 등이 바닥, 앉으면 엉덩이가 좌판 위
  av.skates.forEach(s => { s.g.visible = s.c.visible = m === 'skate'; });
  av.bike.visible = m === 'bike';
  if (ride) { ncRide(av, m, c, m === 'skate' ? clamp(sp / 5, 0, 1) : 1, k, t); if (m === 'bike') { av.wheels.forEach(w => w.rotation.x += sp * dt / (.16 * NC.scale)); ncPedals(av); }
    av.shadow.position.y = .02; av.shadow.scale.setScalar(m === 'bike' ? 1.3 : .9); return; }
  for (const nm of ['chest', 'neck']) B[nm].rotation.x = dmp(B[nm].rotation.x, 0, k);
  for (const s of ['L', 'R']) { B['foot' + s].rotation.x = dmp(B['foot' + s].rotation.x, 0, k); B['fore' + s].rotation.x = dmp(B['fore' + s].rotation.x, 0, k); B['leg' + s].rotation.y = dmp(B['leg' + s].rotation.y, 0, k); }
  B.hips.position.x = dmp(B.hips.position.x, B.hips.userData.rest.x, k); B.hips.rotation.y = dmp(B.hips.rotation.y, 0, k);
  B.tail1.rotation.x = dmp(B.tail1.rotation.x, 0, k); B.tail2.rotation.x = dmp(B.tail2.rotation.x, 0, k); B.tail3.rotation.x = dmp(B.tail3.rotation.x, 0, k);
  B.tail1.rotation.z = Math.sin(t * 2.2 + av.seed) * .12; B.tail2.rotation.z = Math.sin(t * 2.2 + av.seed - .6) * .18; B.tail3.rotation.z = Math.sin(t * 2.2 + av.seed - 1.2) * .22;
  const L2 = ['L', 'R'];
  for (let i = 0; i < 2; i++) {
    const s = L2[i];
    B['leg' + s].rotation.x = dmp(B['leg' + s].rotation.x, lx[i], k); B['leg' + s].rotation.z = dmp(B['leg' + s].rotation.z, lz[i], k);
    B['shin' + s].rotation.x = dmp(B['shin' + s].rotation.x, kn[i], k);
    B['arm' + s].rotation.x = dmp(B['arm' + s].rotation.x, ax[i], k); B['arm' + s].rotation.z = dmp(B['arm' + s].rotation.z, az[i] + (i ? -NC.ARM : NC.ARM), k);   // T자 모델: 팔 내린 게 기본
    B['fore' + s].rotation.y = dmp(B['fore' + s].rotation.y, i ? el[i] : -el[i], k);   // 팔꿈치: T자 모델에서는 y 축
  }
  B.hips.position.y = dmp(B.hips.position.y, B.hips.userData.rest.y + by, k);
  B.spine.rotation.x = dmp(B.spine.rotation.x, lean, k);
  B.head.rotation.y = dmp(B.head.rotation.y, hr, k * .5); B.head.rotation.x = dmp(B.head.rotation.x, hx - lean * .5, k);
  av.rig.body.position.y = dmp(av.rig.body.position.y, 0, k);
  B.hips.rotation.x = dmp(B.hips.rotation.x, st.lie ? -Math.PI / 2 : 0, k);   // 눕기: 몸통 메시가 아니라 뼈대(엉덩이)를 돌려야 외곽선 · 머리까지 같이 눕고 늘어나지 않음
  av.shadow.position.y = .02 - (st.air || 0); av.shadow.scale.setScalar(m === 'bike' ? 1.5 : .9);
}

const PAL = {
  skin: ['#f6cfae', '#ecb991', '#d9a07a', '#f8dcc4'], hair: ['#5a3a2a', '#2b2220', '#7a4e33', '#3b2c25', '#9a6a46'],
  top: ['#8ec1e0', '#f2e2c4', '#e8735a', '#f2c14e', '#7bb38a', '#c8a2d8', '#f4f1ea', '#3e5c86', '#e99aa6', '#3a2f33'],
  bottom: ['#2f3c56', '#5c6b7a', '#c9b896', '#3e5a3e', '#e8e2d6', '#c9862f'], shoe: ['#f4f1ea', '#2f3338', '#d9634e', '#4d6f9a', '#3a2f33'],
  hp: ['#e8735a', '#f4f1ea', '#2f3338', '#7fb2d9', '#f2c14e', '#8fd0bf'], fur: ['#f2e6d6', '#d9a066', '#8a7a6d', '#f6efe6', '#c47a3f', '#4a423d'], bike: ['#4d9a5b', '#3f6fa5', '#c85a46', '#e0b33c', '#2f3338']
};
function randSpec() {
  const r = R(); const species = r < .58 ? 'human' : r < .8 ? 'cat' : 'dog';
  return { species, skin: species === 'human' ? pick(PAL.skin) : pick(PAL.fur), hair: pick(PAL.hair), hairStyle: pick(['short', 'bob', 'bun', 'short']), top: pick(PAL.top), bottom: pick(PAL.bottom), pants: R() < .4 ? 'long' : 'short', shoe: pick(PAL.shoe),
    hp: R() < .45 ? pick(PAL.hp) : null, ear: pick(['#8a6a4a', '#5a4636', '#c49a6a', '#3f3833']), bike: pick(PAL.bike) };
}
