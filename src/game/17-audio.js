/* =========================================================
   15. audio (starts on first input): 물결 · 찰랑임 · 바람 · 새 (낮) · 풀벌레 (밤) · 발소리
   ========================================================= */
let fountG = null, fountL = null;   // 반포 달빛무지개분수 물소리
let AC = null, master, waterG, lapG, lapF, windG, windF, bugG, bugO, nearW = 0;
const AUD = { nextSplash: 0, nextBird: 2, step: 0 };
function startAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
  const len = AC.sampleRate * 4, mk = f => { const b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0); f(d); const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  const brown = mk(d => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.3; } });
  const white = mk(d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  AUD.noise = (() => { const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; waterG = AC.createGain(); waterG.gain.value = 0; brown.connect(lp).connect(waterG).connect(master);
  lapF = AC.createBiquadFilter(); lapF.type = 'bandpass'; lapF.frequency.value = 900; lapF.Q.value = .9; lapG = AC.createGain(); lapG.gain.value = 0; white.connect(lapF).connect(lapG).connect(master);
  windF = AC.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 600; windF.Q.value = .5; windG = AC.createGain(); windG.gain.value = 0; white.connect(windF).connect(windG).connect(master);
  bugO = AC.createOscillator(); bugO.frequency.value = 4400; const am = AC.createGain(); am.gain.value = 0; const lfo = AC.createOscillator(); lfo.frequency.value = 23; const lfoG = AC.createGain(); lfoG.gain.value = .5; lfo.connect(lfoG).connect(am.gain); bugG = AC.createGain(); bugG.gain.value = 0; bugO.connect(am).connect(bugG).connect(master); bugO.start(); lfo.start();
  { const f1 = AC.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1700; f1.Q.value = .5; fountG = AC.createGain(); fountG.gain.value = 0; white.connect(f1).connect(fountG).connect(master);   // 물줄기 쏴아
    const f2 = AC.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 480; fountL = AC.createGain(); fountL.gain.value = 0; brown.connect(f2).connect(fountL).connect(master); }   // 강에 떨어지는 낮은 울림
  startGuitar();
}
/* 반포 버스킹 기타: 가까이 갈수록 크게 (CC0 음원, public/assets/audio/CREDITS.md) */
const GUITAR_URL = new URL('assets/audio/busking-guitar.mp3', document.baseURI).href;
let guitarG = null;
function startGuitar() {
  if (!GUITAR.s || guitarG) return;
  guitarG = AC.createGain(); guitarG.gain.value = 0; guitarG.connect(master);
  const src = window.__GUITAR_MP3 ? Promise.resolve(Uint8Array.from(atob(window.__GUITAR_MP3), c => c.charCodeAt(0)).buffer) : fetch(GUITAR_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  src.then(b => new Promise((res, rej) => AC.decodeAudioData(b, res, rej))).then(buf => { const s = AC.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(guitarG); s.start(); }).catch(e => console.warn('guitar audio', e));
}
function burst(t, dur, f, q, vol, type) { const s = AC.createBufferSource(); s.buffer = AUD.noise; const bf = AC.createBiquadFilter(); bf.type = type || 'bandpass'; bf.frequency.value = f; bf.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(bf).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .05); }
function chirp(t) { const o = AC.createOscillator(), g = AC.createGain(), f0 = RR(2600, 4200); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * RR(1.2, 1.6), t + .06); o.frequency.exponentialRampToValueAtTime(f0 * .9, t + .12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(g).connect(master); o.start(t); o.stop(t + .16); }
function bell() {
  if (!AC) return;
  for (let k = 0; k < 2; k++) { const t = AC.currentTime + k * .11; [2350, 3480].forEach((f, j) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(j ? .04 : .08, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(g).connect(master); o.start(t); o.stop(t + .65); }); }
}
function updateAudio(t, dt) {
  if (!AC) return;
  const now = AC.currentTime, mute = S.mute ? 0 : 1, inTun = tunnelAt(S.s, S.u) !== null;
  const dW = S.u - shoreU(S.s); nearW = clamp(1 - dW / 34, 0, 1) * (inTun ? .25 : 1);
  waterG.gain.setTargetAtTime(mute * (.12 + nearW * .32), now, .5);
  const wave = .5 + .5 * Math.sin(t * 1.05) * Math.sin(t * .41 + 1.3);
  lapG.gain.setTargetAtTime(mute * nearW * nearW * (.02 + .07 * wave), now, .15); lapF.frequency.setTargetAtTime(650 + wave * 500, now, .2);
  const gust = .5 + .5 * Math.sin(t * .23) * Math.sin(t * .11 + 1);
  windG.gain.setTargetAtTime(mute * (inTun ? .004 : .015 + gust * .03 + S.speed * .004), now, .6); windF.frequency.setTargetAtTime(420 + gust * 500, now, .8);
  const night = TS.lamp;
  bugG.gain.setTargetAtTime(mute * (inTun ? 0 : night * .006), now, 1.5);
  if (fountG) { const d = Math.hypot(S.s - BRIDGE_S.banpo, Math.max(0, S.u - shoreU(S.s))), k = clamp(1 - d / 170, 0, 1), sw = .85 + .15 * Math.sin(t * .7); fountG.gain.setTargetAtTime(mute * (inTun ? 0 : .11 * k * k * sw), now, .5); fountL.gain.setTargetAtTime(mute * (inTun ? 0 : .3 * k * k), now, .5); }   // 분수: 반포대교 170m 안
  if (guitarG) { const d = Math.hypot(S.s - GUITAR.s, S.u - GUITAR.u), k = clamp(1 - d / 70, 0, 1); guitarG.gain.setTargetAtTime(mute * (inTun ? 0 : .55 * k * k), now, .4); }   // 기타: 70m 안에서 들림
  if (mute && nearW > .2 && t > AUD.nextSplash) { burst(now, RR(.08, .22), RR(900, 2200), 1.4, .05 * nearW, 'bandpass'); AUD.nextSplash = t + RR(.4, 2.2) / nearW; }
  if (mute && !inTun && night < .5 && t > AUD.nextBird) { const n = Math.floor(RR(1, 4)); for (let i = 0; i < n; i++) chirp(now + i * RR(.12, .2)); AUD.nextBird = t + RR(3, 9); }
  if (mute && !S.sit && !S.air && S.mode === 'walk' && S.speed > .5) { AUD.step += dt * S.speed * 1.7; if (AUD.step > 1) { AUD.step = 0; burst(now, .07, inTun ? 500 : 380, .7, .05, 'lowpass'); } }
}

