/* =========================================================
   14. input: keyboard (WASD / 화살표, Shift 달리기, Space 점프, E 상호작용), mouse, touch (왼쪽 스틱 · 오른쪽 시점 · 두 손가락 확대)
   ========================================================= */
const typing = e => e.target && (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && e.target.type !== 'range'));   // 시간 밀대에 초점이 있어도 키는 게임으로
/* 키 이름: 한글 입력 상태 · 일부 키보드에서 code가 비거나 'Process'로 올 때도 같은 키로 (ㅈㅁㄴㅇ → WASD 등) */
const HANGUL = { 'ㅈ': 'KeyW', 'ㅁ': 'KeyA', 'ㄴ': 'KeyS', 'ㅇ': 'KeyD', 'ㄹ': 'KeyF', 'ㄷ': 'KeyE', 'ㅠ': 'KeyB', 'ㅅ': 'KeyT', 'ㅛ': 'KeyY', 'ㅡ': 'KeyM' };
const keyCode = e => { let c = e.code; if (!c || c === 'Unidentified' || c === 'Process') c = HANGUL[e.key] || (e.key && e.key.length === 1 && /[a-z]/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.key && e.key.startsWith('Arrow') ? e.key : /^[1-3]$/.test(e.key) ? 'Digit' + e.key : e.key === ' ' ? 'Space' : c); return c; };
const clearKeys = () => { for (const k in keys) keys[k] = false; ITEM.eating = false; };

addEventListener('keydown', e => {
  if (typing(e)) return; const code = keyCode(e), ev0 = e; e = { code, preventDefault: () => ev0.preventDefault(), repeat: ev0.repeat }; if (!code) return;
  if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();   // 버튼 · 밀대에 남은 초점 때문에 키가 막히지 않게
  keys[e.code] = true; try { startAudio(); } catch (err) {}
  if (e.repeat) { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); return; }
  if (e.code === 'Space') { jump(); e.preventDefault(); }
  if (e.code === 'KeyF' && ITEM.kind) ITEM.eating = true; else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'KeyF') { doAction(); e.preventDefault(); }
  if (['Digit1', 'Digit2', 'Digit3'].includes(e.code) && shopEl.classList.contains('on')) buy(SHOP_ITEMS[+e.code.slice(5) - 1]);
  if (e.code === 'KeyB') bell(); if (e.code === 'KeyT') S.hOff = (S.hOff + 3) % 24; if (e.code === 'KeyY') S.hOff = 0;
  if (e.code === 'KeyM') S.mute = !S.mute;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { const code = keyCode(e); keys[code] = false; keys[e.code] = false; if (code === 'KeyF') ITEM.eating = false; if (code === 'MetaLeft' || code === 'MetaRight' || e.key === 'Meta') clearKeys(); });   // ⌘ 누른 채 뗀 키는 keyup이 안 와서
addEventListener('blur', clearKeys); document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });
const ptrs = new Map(); const stickEl = document.getElementById('stick'), knobEl = document.getElementById('knob');
/* 앞으로 가기 고정 (자전거 · 인라인, 터치): 조이스틱을 위로 끝까지 올린 채 손을 떼면 계속 앞으로. 조이스틱을 다시 만지면 풀림, 다른 곳을 끌면 시점 돌리기 */
const CRUISE = { on: false, x: 0, y: 0 };
function cruiseOn(p) { Object.assign(CRUISE, { on: true, x: p.ox, y: p.oy }); stick.on = false; stick.rx = 0; stick.ry = -.85; stickEl.classList.add('lock'); knobEl.classList.add('lock'); knobEl.style.transform = `translate(${p.ox}px,${p.oy - SR * .8 * .85}px)`; }
function cruiseOff() { if (!CRUISE.on) return; CRUISE.on = false; stick.rx = stick.ry = 0; for (const el of [stickEl, knobEl]) el.classList.remove('on', 'lock'); }
/* 감도: 화면 크기에 맞춤. 화면 폭을 한 번 쓸면 약 반 바퀴, 스틱 반경은 짧은 변의 11% (손가락이 조금만 움직여도 충분히) */
let TOUCH_YAW = .0068, TOUCH_PITCH = .0046, SR = 62;
const HOLD_MS = 160;   // 이만큼 누르고 있다가 끌면 이동, 바로 쓸면 둘러보기
function fitTouch() { const w = innerWidth, h = innerHeight, m = Math.min(w, h); SR = clamp(m * .12, 44, 72); TOUCH_YAW = Math.PI * .95 / w; TOUCH_PITCH = 1.0 / h; const el = document.getElementById('stick'); if (el) { const d = Math.round(SR * 2.3); el.style.width = el.style.height = d + 'px'; el.style.margin = `${-d / 2}px 0 0 ${-d / 2}px`; } }
fitTouch(); addEventListener('resize', fitTouch);
let pinch = 0, lastTap = 0;
function goLandscape() {}   // 세로 · 가로 모두 플레이 가능
/* 한 손 조작: 땅을 톡 → 거기로 걸어감, 두 번 톡 → 뛰어감, 끌기 → 둘러보기, 두 손가락 → 확대 · 축소, 꾹 누르기 → (들고 있으면) 먹기.
   왼쪽을 누르고 끌면 그때부터 조이스틱 (두 손 조작도 그대로) */
function invP(x, z) { let s = -z, u = 0; for (let i = 0; i < 4; i++) { const t = tangent(s); u = (x - cx(s)) / (-t[1]); s = -z + t[0] * u; } return [s, u]; }
const _rc = new THREE.Raycaster(), _rv = new THREE.Vector2();
function screenToSU(cx_, cy_) {
  _rv.set(cx_ / innerWidth * 2 - 1, -cy_ / innerHeight * 2 + 1); _rc.setFromCamera(_rv, camera); const o = _rc.ray.origin, d = _rc.ray.direction;
  let prev = null; for (let t = .5; t < 260; t *= 1.04) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, [s, u] = invP(x, z), g = walkY(s, u); if (y <= g) return [s, u]; prev = [s, u]; t += .3; }
  return null;
}
const tapRing = new THREE.Mesh(new THREE.RingGeometry(.2, .235, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); tapRing.renderOrder = 3; scene.add(tapRing);
function tapMove(x, y, run) { if (demoAuto()) return; const hit = screenToSU(x, y); if (!hit) return; const [s, u] = hit; if (Math.hypot(s - S.s, u - S.u) > 220) return; if (S.sit) standUp(); S.target = { s, u, run: run || Math.hypot(s - S.s, u - S.u) > 25, stuck: 0 }; P(s, u, walkY(s, u) + .06, tapRing.position); tapRing.material.opacity = .45; tapRing.scale.setScalar(1); }
canvas.addEventListener('pointerdown', e => { if (DEMO) return;
  startAudio(); goLandscape(); try { canvas.focus({ preventScroll: true }); } catch (_) {} try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  // 걷기: 톡 = 그곳으로 걸어가기, 두 번 톡 = 뛰어가기, 쓸기 = 둘러보기, 꾹 = 먹기
  // 자전거: 화면을 누르고 있으면 앞으로, 누른 채 손가락을 좌우로 옮기면 핸들 (두 번째 손가락으로 쓸면 둘러보기)
  let bike = !demoAuto() && e.pointerType !== 'mouse' && S.mode !== 'walk' && ![...ptrs.values()].some(p => p.stick);
  if (bike && CRUISE.on) { if (Math.hypot(e.clientX - CRUISE.x, e.clientY - CRUISE.y) < SR * 1.4) cruiseOff(); else bike = false; }   // 고정 중: 조이스틱을 만지면 다시 조작, 다른 곳은 둘러보기   // 컴퓨터(마우스)는 조이스틱 없음: 끌기 = 시야
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, stick: bike, bike, cand: false, t0: performance.now(), moved: 0, mouse: e.pointerType === 'mouse' });
  if (bike) { stick.on = true; stick.rx = 0; stick.ry = 0; S.target = null; stickEl.style.transform = knobEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; stickEl.classList.add('on'); knobEl.classList.add('on'); }   // 자전거: 누른 자리에 작은 조이스틱
  pinch = 0; e.preventDefault();
});
canvas.addEventListener('pointermove', e => { if (DEMO) return;
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (p.bike) {   // 위로 끌면 앞으로, 아래로 끌면 뒤로, 좌우로 끌면 핸들. 범위는 화면 짧은 변의 약 20%
    const span = SR; let x = (e.clientX - p.ox) / span, y = (e.clientY - p.oy) / span; const l = Math.hypot(x, y);
    if (l > 1) { p.ox += (x / l) * (l - 1) * span * .012; p.oy += (y / l) * (l - 1) * span * .012; x /= l; y /= l; stickEl.style.transform = `translate(${p.ox}px,${p.oy}px)`; }   // 멀리 끌면 조이스틱이 아주 조금씩 따라옴
    stick.rx = x; stick.ry = y; knobEl.style.transform = `translate(${p.ox + x * span * .8}px,${p.oy + y * span * .8}px)`; p.moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; return;
  }
  {
    const cams = [...ptrs.values()].filter(q => !q.stick);
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.moved += Math.abs(dx) + Math.abs(dy);
    if (p.moved < (p.mouse ? 2 : 10)) { p.x = e.clientX; p.y = e.clientY; return; }
    if (cams.length >= 2) { const [a, b] = cams; p.x = e.clientX; p.y = e.clientY; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) setDist((FP ? 2.0 : camDist) * pinch / d); pinch = d; return; }
    camYaw -= dx * (e.pointerType === 'mouse' ? .0062 : TOUCH_YAW); camPitch = clamp(camPitch + dy * (e.pointerType === 'mouse' ? .0042 : TOUCH_PITCH), FP ? -.7 : .02, 1.1); lastDrag = clock.elapsedTime;
  }
  p.x = e.clientX; p.y = e.clientY;
});
const endP = e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (p.stick) { if (S.mode !== 'walk' && stick.ry < -.9 && Math.abs(stick.rx) < .4 && e.type !== 'blur') cruiseOn(p); else { stick.on = false; stick.rx = stick.ry = 0; stickEl.classList.remove('on'); knobEl.classList.remove('on'); } }
  else if (e.type === 'pointerup' && e.pointerType !== 'mouse' && p.moved < 12 && performance.now() - p.t0 < 300 && !p.ate && S.mode === 'walk') { const now = performance.now(), dbl = now - lastTap < 340; lastTap = dbl ? 0 : now; tapMove(e.clientX, e.clientY, dbl); }   // 톡 = 걸어가기, 두 번 톡 = 뛰어가기
  if (p.ate) ITEM.eating = false;
  ptrs.delete(e.pointerId); pinch = 0;
};
/* 꾹 누르기: 들고 있는 걸 먹기 (떼면 멈춤) */
function updateHold() { for (const p of ptrs.values()) if (!p.mouse && !p.stick && !p.ate && p.moved < 12 && ITEM.kind && performance.now() - p.t0 > 420) { p.ate = true; ITEM.eating = true; } }
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', endP); canvas.addEventListener('lostpointercapture', endP);
addEventListener('blur', () => { for (const id of [...ptrs.keys()]) endP({ pointerId: id, type: 'blur' }); });
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const id of [...ptrs.keys()]) endP({ pointerId: id, type: 'hidden' }); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
for (const el of [canvas, document.getElementById('shop'), document.getElementById('bub'), document.getElementById('act')]) if (el) { el.addEventListener('touchstart', e => { if (e.target === canvas) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault()); }
document.addEventListener('selectstart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (DEMO) return; setDist((FP ? 1.9 : camDist) + e.deltaY * .005); }, { passive: false });
/* 말풍선 (물체 위): 벤치 · 평상 · 돗자리 · 따릉이 · 편의점 '사기'. 아래 버튼: 계단에서 '앉기', 자전거 '내리기', 들고 있으면 '먹기 · 그만 먹기 · 버리기' */
const bubEl = document.getElementById('bub'), actBtn = document.getElementById('act'), shopEl = document.getElementById('shop');
shopEl.innerHTML = SHOP_ITEMS.map(k => `<button class="tip on" data-k="${k}" aria-label="${k} 사기"></button>`).join('');
function makeShopIcons() {   // 작은 화면 밖 렌더러로 물건을 3D로 한 번 그려서 버튼 그림으로
  try { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(128, 128); r.setPixelRatio(1); r.outputEncoding = THREE.sRGBEncoding;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(2, 3, 2.5); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 1, .01, 10);
    for (const btn of shopEl.querySelectorAll('button')) { const m = itemMesh(btn.dataset.k); m.position.set(0, 0, 0); m.rotation.set(.35, -.6, 0); m.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(m), c = bx.getCenter(V3()), sz = bx.getSize(V3()).length();
      sc.add(m); cam.position.set(c.x, c.y + sz * .2, c.z + sz * 1.35); cam.lookAt(c); r.render(sc, cam); btn.style.backgroundImage = `url(${r.domElement.toDataURL()})`; sc.remove(m); }
    r.dispose(); r.forceContextLoss && r.forceContextLoss(); } catch (e) { shopEl.querySelectorAll('button').forEach(b => b.textContent = b.dataset.k); }
}
shopEl.addEventListener('pointerdown', e => { if (!shopEl.classList.contains('on')) return; const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (b) { startAudio(); buy(b.dataset.k); } });
let BUB = null, BOT = [], bubKey = '', botKey = '';
const PARK = { on: false, s: 0, u: 0, h: 0, g: null };
function parkBike() {   // 내린 자리에 자전거를 세워 둠
  if (PARK.g) { scene.remove(PARK.g); PARK.g = null; }
  const g = new THREE.Group(), bm = new THREE.Mesh(bikeGeo(lin(playerSpec.bike)), propMat); bm.castShadow = true; g.add(bm); for (const z of [-.52, .52]) { const w = new THREE.Mesh(wheelGeo(), propMat); w.position.set(0, .33, z); g.add(w); }
  const vx = Math.cos(S.heading), vz = -Math.sin(S.heading), t = tangent(S.s); const ps = S.s + (vx * t[0] + vz * t[1]) * .55, pu = S.u + (-vx * t[1] + vz * t[0]) * .55;
  P(ps, pu, walkY(ps, pu), g.position); g.rotation.set(0, S.heading, .14); scene.add(g); Object.assign(PARK, { on: true, s: ps, u: pu, h: S.heading, g });
}
function getOff() { if (S.mode !== 'bike') return; setMode('walk'); parkBike(); }
function getOn(fromPark) { dropItem(); if (fromPark && PARK.g) { scene.remove(PARK.g); PARK.g = null; PARK.on = false; S.heading = PARK.h; } setMode('bike'); }
/* 편의점 물건: 손에 들고, '먹기'를 누르면 먹는 동작, 모두 5초 먹으면 사라짐 */
const ITEM = { kind: null, mesh: null, eaten: 0, eating: false };
const canTex = canvasTex(256, 128, (g, w, h) => {   // 맥주 캔 라벨 (카스 느낌, 이름은 살짝 바꿈)
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1f56b4'); gr.addColorStop(.5, '#2f6fd0'); gr.addColorStop(1, '#173f8c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4f6fa'; g.fillRect(0, h * .3, w, h * .4); g.fillStyle = '#d8262c'; g.fillRect(0, h * .28, w, 5); g.fillRect(0, h * .7 - 5, w, 5);
  g.fillStyle = '#1f56b4'; g.font = `italic 900 ${h * .32}px Arial Black, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [w * .25, w * .75]) g.fillText('KASS', x, h * .51);
  g.fillStyle = '#ffffff'; g.font = `700 ${h * .1}px Arial, sans-serif`; for (const x of [w * .25, w * .75]) g.fillText('FRESH', x, h * .85);
});
function itemMesh(kind) {
  if (kind === '맥주') { const g = new THREE.Group(), lab = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .1, 16, 1, true).translate(0, .06, 0), new THREE.MeshStandardMaterial({ map: canTex, roughness: .35, metalness: .3 }));
    const top = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries([vcol(cyl(.034, .028, .018, 16).translate(0, .11, 0), lin('#d9dde0')), vcol(cyl(.028, .034, .012, 16), lin('#c9cdd0'))]), propMat);
    g.add(lab, top); lab.castShadow = top.castShadow = true; g.scale.setScalar(1.5); g.userData.base = 1.5; return g; }
  const parts = kind === '맥주' ? [vcol(cyl(.034, .034, .12, 10), lin('#2a5caa')), vcol(cyl(.03, .034, .015, 10).translate(0, .12, 0), lin('#d9dde0')), vcol(cyl(.0345, .0345, .03, 10).translate(0, .05, 0), lin('#f4f2ec'))]
    : kind === '컵라면' ? [vcol(cyl(.04, .055, .1, 12), lin('#f4f2ec')), vcol(cyl(.056, .056, .03, 12).translate(0, .05, 0), lin('#d23c2c')), vcol(cyl(.058, .058, .008, 12).translate(0, .1, 0), lin('#e9e4d8'))]
    : [vcol(box(.16, .09, .12).translate(0, -.03, 0), lin('#d23c2c')), vcol(box(.165, .02, .125).translate(0, .015, 0), lin('#f4f2ec')), vcol(new THREE.SphereGeometry(.035, 6, 4).scale(1.6, 1, 1).translate(.02, .07, 0), lin('#c9853f')), vcol(cyl(.008, .008, .06, 4).rotateZ(1.2).translate(-.05, .085, 0), lin('#f4efe4'))];
  const m = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(parts), propMat); m.scale.setScalar(kind === '맥주' ? 1.5 : 1.9); m.userData.base = m.scale.x; m.castShadow = true; return m;
}
function buy(kind) { dropItem(); ITEM.kind = kind; ITEM.eaten = 0; ITEM.eating = false; ITEM.two = kind !== '맥주'; ITEM.mesh = itemMesh(kind); ITEM.hint = 3.5; bell2(); }
function dropItem() { if (ITEM.mesh) { ITEM.mesh.parent && ITEM.mesh.parent.remove(ITEM.mesh); } ITEM.kind = null; ITEM.mesh = null; ITEM.eating = false; }
function updateItem(dt) { if (!ITEM.kind) return; ITEM.hint = Math.max(0, (ITEM.hint || 0) - dt);
  if (ITEM.eating) { ITEM.eaten += dt; if (ITEM.eaten >= 5) { dropItem(); return; } }
  const m = ITEM.mesh, k = Math.max(.3, 1 - ITEM.eaten / 5) * m.userData.base; m.scale.setScalar(k);
  if (ITEM.two) { if (m.parent !== me.rig.B.chest) me.rig.B.chest.add(m); const e = ITEM.eating ? 1 : 0; m.userData.e = dmp(m.userData.e || 0, e, .15); m.position.set(0, -.2 + .2 * m.userData.e, .27 - .05 * m.userData.e); m.rotation.set(-.15 * m.userData.e, 0, 0); }   // 두 손으로 앞에 들기
  else { const hd = me.rig.B.handR; if (m.parent !== hd) hd.add(m); m.position.set(0, -.07, .04); hd.getWorldQuaternion(_iq); me.root.getWorldQuaternion(_iq2); m.quaternion.copy(_iq.invert().multiply(_iq2)); if (ITEM.eating) m.rotateX(-.9 * (.6 + .4 * Math.sin(performance.now() / 160))); } }   // 맥주: 손에 세로로
const _iq = new THREE.Quaternion(), _iq2 = new THREE.Quaternion();
function bell2() { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 1320; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .25); o.connect(g).connect(master); o.start(t); o.stop(t + .3); }
function sitZone() { if (S.sit || S.air || S.mode !== 'walk') return null; for (const f of SITZ) { const z = f(S.s, S.u); if (z) return z; } return null; }
function nearestBubble() {
  if (S.sit) return null;   // 앉아 있을 땐 다른 땅을 톡 하면 일어나서 그리로
  if (S.mode === 'bike') return null;
  if (S.mode === 'skate') { const k = nearSkate(); return k ? { at: P(k.s, k.u, walkY(k.s, k.u) + 1.9), opts: [{ label: '인라인 반납', fn: () => { setMode('walk'); clearSkatePark(); } }] } : null; }   // 아무 대여소에서나 반납
  { const k = nearSkate(), st = STATIONS.find(x => Math.hypot(S.s - x.s, S.u - x.u) < 5.5);
    if (k && (!st || Math.hypot(S.s - k.s, S.u - k.u) < Math.hypot(S.s - st.s, S.u - st.u))) return { at: P(k.s, k.u, walkY(k.s, k.u) + 1.9), opts: SKATE_COLS.map(([c, n]) => ({ label: `<em class="dot" style="background:${c}"></em>${n}`, fn: () => rentSkate(c) })) }; }   // 빌릴 때 색 고르기
  if (SKP.on && Math.hypot(S.s - SKP.s, S.u - SKP.u) < 3.5) return { at: P(SKP.s, SKP.u, walkY(SKP.s, SKP.u) + 1.3), opts: [{ label: '인라인 타기', fn: skateOn }] };
  if (PARK.on && Math.hypot(S.s - PARK.s, S.u - PARK.u) < 4.5) return { at: P(PARK.s, PARK.u, walkY(PARK.s, PARK.u) + 1.5), opts: [{ label: '타기', fn: () => getOn(true) }] };
  for (const st of STATIONS) if (Math.hypot(S.s - st.s, S.u - st.u) < 5.5) return { at: P(st.s, st.u, walkY(st.s, st.u) + 1.9), opts: [{ label: '따릉이 타기', fn: () => getOn(false) }] };
  const n = seatsNear(4.6)[0]; if (n && !S.air) return { at: P(n[1].s, n[1].u, n[1].y + .95), opts: [{ label: n[1].lie ? '눕기' : '앉기', fn: () => sitOn(n[1]) }] };
  return null;
}
function bottomOpts() {
  const o = [];
  if (S.mode === 'bike' && S.speed < 1.2) o.push({ label: '내리기', fn: getOff });
  if (S.mode === 'skate' && S.speed < 1.2) o.push({ label: '내리기', fn: skateOff });
  if (ITEM.kind) { if (ITEM.hint > 0) o.push({ label: MOBILE ? '화면을 꾹 누르고 있으면 먹어요' : 'F를 누르고 있으면 먹어요', fn: () => {} }); if (BINS.some(b => Math.hypot(S.s - b.s, S.u - b.u) < 3.5)) o.push({ label: '버리기', fn: dropItem }); }
  const z = sitZone(); if (z) o.push({ label: '앉기', fn: () => sitOn(z) });
  return o;
}
/* 인라인: 빌릴 때 색 고르기, 아무 데서나 벗어 두기(그 자리에 놓임) · 다시 타기 */
const SKATE_COLS = [['#e9634e', '빨강'], ['#8fd0bf', '민트'], ['#3e78b8', '파랑'], ['#f2c14e', '노랑'], ['#2f3338', '검정']];
const SKP = { on: false, s: 0, u: 0, g: null }, _skg = {};
function applySkateColor() { const c = S.skateCol || '#e9634e', g = _skg[c] || (_skg[c] = skateGeo(c)); if (me) me.skates.forEach(m => { m.geometry = g; }); }
function clearSkatePark() { if (SKP.g) { scene.remove(SKP.g); SKP.g = null; } SKP.on = false; }
function rentSkate(c) { dropItem(); clearSkatePark(); S.skateCol = c; applySkateColor(); setMode('skate'); }
function skateOff() { if (S.mode !== 'skate') return; setMode('walk'); clearSkatePark();
  const g = new THREE.Group(), col = lin(S.skateCol || '#e9634e');
  for (const dz of [-.08, .08]) { const m = new THREE.Mesh(inlineGeo(col), propMat); m.position.set(0, 0, dz); m.castShadow = true; g.add(m); }
  const vx = Math.cos(S.heading), vz = -Math.sin(S.heading), t = tangent(S.s), ps = S.s + (vx * t[0] + vz * t[1]) * .5, pu = S.u + (-vx * t[1] + vz * t[0]) * .5;
  P(ps, pu, walkY(ps, pu), g.position); g.rotation.y = S.heading; scene.add(g); Object.assign(SKP, { on: true, s: ps, u: pu, g }); }
function skateOn() { if (!SKP.on) return; dropItem(); clearSkatePark(); applySkateColor(); setMode('skate'); }
const nearSkate = () => SKATE_SPOTS.find(k => Math.hypot(S.s - k.s, S.u - k.u) < 4.5);
/* 따릉이 벨 (모바일): 자전거 탈 때만 왼쪽 아래에. 캔버스 밖 버튼이라 조이스틱 손가락과 따로 눌려요 */
const bellBtn = document.getElementById('bellBtn');
bellBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); startAudio(); bell(); bellBtn.classList.remove('ring'); void bellBtn.offsetWidth; bellBtn.classList.add('ring'); });
bellBtn.addEventListener('contextmenu', e => e.preventDefault());
function doAction() { const o = (BUB && BUB.opts[0]) || BOT[0]; if (o) { o.fn(); startAudio(); } }
const chips = opts => opts.map((o, i) => `<b data-i="${i}">${o.label}</b>`).join('<span></span>');
const _bv = V3();
function updateAction(dt) {
  updateItem(dt || 0);
  BUB = nearestBubble(); BOT = bottomOpts();
  const bk = BUB ? BUB.opts.map(o => o.label).join('|') : '', ok = BOT.map(o => o.label).join('|');
  if (bk !== bubKey) { bubKey = bk; bubEl.innerHTML = BUB ? chips(BUB.opts) + (BUB.opts.length === 1 ? '<i>E</i>' : '') : ''; }
  if (ok !== botKey) { botKey = ok; actBtn.innerHTML = chips(BOT); }
  if (BUB) { _bv.copy(BUB.at).project(camera); const vis = _bv.z < 1 && Math.abs(_bv.x) < 1.1 && Math.abs(_bv.y) < 1.1; bubEl.style.left = ((_bv.x * .5 + .5) * innerWidth).toFixed(1) + 'px'; bubEl.style.top = ((-_bv.y * .5 + .5) * innerHeight).toFixed(1) + 'px'; bubEl.classList.toggle('on', vis); } else bubEl.classList.remove('on');
  actBtn.classList.toggle('on', BOT.length > 0);
  bellBtn.classList.toggle('on', MOBILE && S.mode === 'bike');
  const nearShop = S.mode === 'walk' && !S.sit && SHOPS.some(sh => Math.hypot(S.s - sh.s, S.u - sh.u) < 11); shopEl.classList.toggle('on', nearShop);
}
for (const [el, src] of [[bubEl, () => BUB && BUB.opts], [actBtn, () => BOT]]) el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); startAudio(); const b = e.target.closest('b'), list = src(); if (!list || !list.length) return; const o = list[b ? +b.dataset.i : 0]; if (o) o.fn(); });
/* 아이패드 · 태블릿: 첫 터치에 전체화면 (시계 · 하단바 숨김). 홈 화면에 추가한 웹앱이면 이미 전체 화면 */
{ const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const goFull = () => { if (standalone || document.fullscreenElement || document.webkitFullscreenElement) return; const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) try { const r = f.call(el); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
  if (MOBILE || navigator.maxTouchPoints > 1) { addEventListener('touchend', goFull, { passive: true }); addEventListener('click', goFull); } }
if (MOBILE) document.body.classList.add('touch'); if (DEMO) document.body.classList.add('demo');
/* 시간대 패널 (임시): 시계 버튼으로 열고 닫기, 밀대로 시각, '지금'으로 실제 서울 시각 */
{ const btn = document.getElementById('todBtn'), pan = document.getElementById('todPanel'), sl = document.getElementById('todSl'), lb = document.getElementById('todLb');
  const show = h => { const hh = Math.floor(h), mm = Math.floor((h % 1) * 60); lb.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  btn.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); pan.classList.toggle('on'); sl.value = ((TS.h + S.hOff) % 24).toFixed(2); show(+sl.value); });
  pan.addEventListener('pointerdown', e => e.stopPropagation());
  sl.addEventListener('input', () => { S.hOff = ((+sl.value - TS.h) % 24 + 24) % 24; show(+sl.value); });
  document.getElementById('todNow').addEventListener('click', () => { S.hOff = 0; sl.value = TS.h.toFixed(2); show(TS.h); });
  document.getElementById('todX').addEventListener('click', () => pan.classList.remove('on')); }

