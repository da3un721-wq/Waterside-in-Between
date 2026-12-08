/* =========================================================
   16. time of day: the real time in Seoul now (T: +3 h, Y: back to now)
   ========================================================= */
const LN = c => c.clone().convertSRGBToLinear();
const BGOLD = new THREE.Color('#ffb05a').convertSRGBToLinear();
const TS = { h: seoulNow().h, lamp: 0, realT: 0 }; let STT = 0, LD = V3(0, 1, 0);
function stepTod(dt, t) {
  STT += dt; if ((TS.realT -= dt) <= 0) { TS.h = seoulNow().h; TS.realT = 1; }
  const H = (TS.h + S.hOff) % 24, sp = sunAt(H), eve = H >= 12, P_ = palette(sp.alt, eve);
  skyU.uZen.value.copy(LN(P_.zen)); skyU.uHor.value.copy(LN(P_.hor)); skyU.uGlow.value.copy(LN(P_.glow)); skyU.uSun.value.copy(sp.dir); skyU.uStars.value = P_.star; skyU.uHG.value = P_.hg2; skyU.uTime.value = STT; SKYM.position.copy(camera.position);
  LD = sp.alt > -2 ? sp.dir.clone().setY(Math.max(sp.dir.y, .07)).normalize() : skyU.uMoon.value.clone();
  sun.color.copy(LN(P_.sun)); sun.intensity = P_.si; hemi.color.copy(LN(P_.hs)); hemi.groundColor.copy(LN(P_.hg)); hemi.intensity = P_.hi;
  scene.fog.color.copy(LN(P_.fog)); scene.fog.density = MOBILE ? .0011 : .00052;
  cloudMat.color.copy(LN(P_.cl)).multiplyScalar(.75); cloudMat.emissive.copy(LN(P_.cl)); cloudMat.emissiveIntensity = .35;
  bloom.strength = P_.bs; bloom.threshold = .88; bloom.radius = .55;
  const fu = finalPass.uniforms; fu.exposure.value = P_.ex; fu.sat.value = P_.sat; fu.lift.value.set(P_.lr, P_.lg, P_.lb); fu.gain.value.set(P_.gr, P_.gg, P_.gb);
  const lOn = sp.alt < 8 ? 1 : 0; TS.lamp += (lOn - TS.lamp) * Math.min(1, dt * 2); const l = TS.lamp;
  matLamp.emissiveIntensity = .05 + l * 5; matBLamp.emissiveIntensity = matLamp.emissiveIntensity; LITFOG.value = 1 - l * .78; matLed.emissiveIntensity = l * 2;
  GLOWS.forEach(m => m.color.setScalar(.3 + 1.4 * l)); BMATS.forEach(m => m.emissive.setScalar(0)); ARCHMAT.emissiveIntensity = l * 1.25; ARCHMAT2.emissiveIntensity = l * 1.15; PIERMATS.forEach(m => m.opacity = l * (m.userData.k || .55)); matVLit.color.setScalar(.85 + .05 * l); matNeon.color.setScalar(.55 + 1.55 * l);
  /* 밤 빛 번짐: 불빛(가로등 · 다리 LED · 아치)만 은은하게 번지도록 기준을 낮추고 반경을 넓힘. 폰은 밤에만 낮은 해상도로 켬 */
  bloom.threshold = .88 + .04 * l; bloom.radius = .5 + .4 * l; bloom.strength = Math.max(P_.bs, 1.35 * l); if (MOBILE) bloom.enabled = l > .05; LAMPU.uLK.value = l * 1.1; if (HALO.mat) HALO.mat.opacity = l * .85;   // 다리 몸체는 빛나지 않고 조명만
  fountainMats.forEach(m => { m.uniforms.uNight.value = l; m.uniforms.uDay.value.copy(LN(P_.hs)).lerp(CC_('#ffffff'), .55).multiplyScalar(.6 + .5 * Math.min(1, P_.si / 2)); });
  WM.uTime.value = STT; WM.uSun.value.copy(sp.alt > -2 ? sp.dir : LD); WM.uSunC.value.copy(LN(P_.glow)); WM.uSh.value.copy(LN(P_.sh)); WM.uMid.value.copy(LN(P_.mid)); WM.uDeep.value.copy(LN(P_.deep)); WM.uHor.value.copy(LN(P_.hor)); WM.uFog.value.copy(LN(P_.fog)); WM.uFD.value = MOBILE ? .0011 : .00052; WM.uSpark.value = P_.spark * (sp.alt > -1 ? 1 : 0); WM.uNight.value = l; WM.uRefl.value = P_.refl;
  rimU.value.copy(LN(P_.sun)); rimIU.value = .3 + .15 * l;
  matApt.emissiveIntensity = l * .3; matGlass.emissiveIntensity = l * .22;   // 건물은 한강보다 덜 밝게 TRAINMATS.side.emissiveIntensity = .15 + l * 1.5; TRAINMATS.front.emissiveIntensity = .2 + l * 1.4; TRAINMATS.glow.opacity = l * .7; if (NAMSAN.lmat) NAMSAN.lmat.emissiveIntensity = .2 + l * 2.2;
  if (SEVIT.glass) { SEVIT.glass.emissive.setHSL((t * .02) % 1, .55, .6); SEVIT.glass.emissiveIntensity = l * .45; }
  POOLMATS.forEach(m => m.emissiveIntensity = .25 + l * .5);
  const av = .55 + .5 * l; avBodyMat.color.setScalar(av); avHeadMat.color.setScalar(av); for (const k in faceMats) faceMats[k].color.setScalar(av);
}

