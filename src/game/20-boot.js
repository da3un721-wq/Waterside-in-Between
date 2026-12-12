/* =========================================================
   16. boot: parse the embedded character model, build the world
   ========================================================= */
const hot = window.claude && window.claude.hot;
const GLB_URL = new URL('assets/character.glb', document.baseURI).href;   // public/assets/character.glb
const CHARS_URL = new URL('assets/chars.json', document.baseURI).href;   // 새 캐릭터 (lab/character → public/assets/chars.json)
function boot(data) {
  const glb = window.__CHAR_GLB ? Promise.resolve(Uint8Array.from(atob(window.__CHAR_GLB), c => c.charCodeAt(0)).buffer)   // 한 파일 미리보기용 (모델을 글자로 품은 경우)
    : fetch(GLB_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  const chars = window.__NC_DATA ? Promise.resolve(window.__NC_DATA) : fetch(CHARS_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  Promise.all([glb, chars]).then(([buf, cd]) => { NC.data = cd; return buf; }).then(buf => new THREE.GLTFLoader().parse(buf, '', gltf => {
    gltf.scene.traverse(o => { if (o.isMesh) CHAR[o.name] = o.geometry; });
    prepareBody(CHAR.body);
    if (data && data.s) { S.s = data.s; S.u = data.u; S.heading = data.heading; S.species = data.species || 'human'; S.hp = !!data.hp; intro = 1; }
    buildWorld(); buildNPCs(); rebuildPlayer();
    camYaw = S.heading; resize(); P(S.s, S.u, walkY(S.s, S.u), me.root.position);
    stepTod(0, 0); makeShopIcons(); canvas.classList.add('on'); try { canvas.focus({ preventScroll: true }); } catch (_) {} frame();
    if (hot && hot.snapshot) hot.snapshot(() => ({ s: S.s, u: S.u, heading: S.heading, species: S.species, hp: S.hp }));
    window.mulgil = { scene, CHAR, me: () => me, npcs, species: s => { S.species = s; rebuildPlayer(); }, P: (s, u, y) => P(s, u, y || 0).toArray(), K: { YO, BO, HO, L, BRIDGE_S, NADEUL }, look: (s, u) => { S.heading = camYaw = headingToward(S.s, S.u, s, u); }, mode: m => setMode(m), face: d => { const t = tangent(S.s); const h = d > 0 ? Math.atan2(-t[1], t[0]) : Math.atan2(t[1], -t[0]); S.heading = h; camYaw = h; }, fp: v => setDist(v ? .5 : 6.3), front: (dd, pp) => { camYaw = S.heading + Math.PI; camDist = dd; camPitch = pp; lastDrag = 1e9; }, S, cam: (y, d, p) => { camYaw = y; camDist = d; camPitch = p; lastDrag = 1e9; }, ride: () => setMode("bike"), cy: () => camYaw, ray: (x, y) => screenToSU(x, y), buy: k => buy(k), eat: v => { ITEM.eating = v; }, wm: () => WM, water: () => water, dbg: (s, u) => ({ g: groundY(s, u), w: walkY(s, u), r: RAISED.map((f, i) => [i, f(s, u)]).filter(x => x[1] !== null && x[1] !== undefined), lv: leveeU(s), wu: westU(s), lane: onLane(s, u, 0), tun: tunnelAt(s, u) }), look: (ds, du, d, p) => { const h = headingToward(S.s, S.u, S.s + ds, S.u + du); S.heading = h; camYaw = h; if (d) camDist = d; if (p !== undefined) camPitch = p; lastDrag = 1e9; }, hour: h => { S.hOff = ((h - TS.h) % 24 + 24) % 24; }, sit: i => sitOn(SEATS[i]), SEATS, walkable, walkY, go: (s, u, h) => { S.s = s; S.u = u; S.y = walkY(s, u); S.air = false; S.snap = true; S.sit = null; if (h !== undefined) { S.heading = h; camYaw = h; } intro = 1; } };
  }, err => { console.error('character model failed to load', err); })).catch(err => console.error('character model failed to load', err));
}
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data || {});
