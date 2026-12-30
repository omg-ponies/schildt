// Alla ljud räknas fram i webbläsaren. Inga ljudfiler. Webbläsaren släpper på ljudet först när man har tryckt någonstans.
const NYCKEL = 'sigridsberg-ljud', R = Math.random; let c = null, ut, brus, lager, mot, pa = true, tyst = false, sist = 0, fagel = 0, natt = 0, knaster = 0;
try { pa = localStorage.getItem(NYCKEL) !== '0'; } catch { }

function starta() {
  if (!pa) return; if (!c) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { } bygg(new K()); } if (c.state !== 'running' && !document.hidden) c.resume();
}
function bygg(k) {
  c = k; ut = c.createGain(); ut.gain.value = .8; const g = c.createDynamicsCompressor(); g.threshold.value = -14; g.ratio.value = 6; ut.connect(g); g.connect(c.destination);
  brus = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = brus.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  const slinga = (typ, f, q, lfo, djup) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(), n = c.createGain(), o = c.createOscillator(), m = c.createGain(); s.buffer = brus; s.loop = true; b.type = typ; b.frequency.value = f; b.Q.value = q; n.gain.value = 0; v.gain.value = 1 - djup; o.frequency.value = lfo; m.gain.value = djup; o.connect(m); m.connect(v.gain); s.connect(b); b.connect(v); v.connect(n); n.connect(ut); s.start(0, R() * 2); o.start(); return n.gain; };
  lager = { vatten: slinga('lowpass', 520, .4, .17, .45), krus: slinga('bandpass', 1500, .8, .29, .5), vind: slinga('bandpass', 330, .5, .07, .5), eld: slinga('lowpass', 260, .5, 1.7, .2), regn: slinga('bandpass', 4200, .35, .11, .15), tak: slinga('bandpass', 820, .5, .23, .2) };
  const a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), p = c.createGain(), h = c.createOscillator(), hg = c.createGain(), v = c.createGain(), w = c.createBufferSource(), wf = c.createBiquadFilter(), wg = c.createGain(); // motorn: två toner som puttrar genom ett filter, och knivarnas vin
  a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.Q.value = 1.2; p.gain.value = .62; h.type = 'sine'; hg.gain.value = .38; h.connect(hg); hg.connect(p.gain); v.gain.value = 0; a.connect(f); b.connect(f); f.connect(p); p.connect(v); v.connect(ut); w.buffer = brus; w.loop = true; wf.type = 'bandpass'; wf.Q.value = 2.5; wg.gain.value = 0; w.connect(wf); wf.connect(wg); wg.connect(ut); for (const o of [a, b, h, w]) o.start(); mot = { a, b, h, f, v, wf, wg };
}
const spelar = () => pa && c && c.state === 'running' && !tyst;
function kedja(vol, tid, nar, stig, sida) { const t = c.currentTime + nar, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + stig); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(tid, stig + .01)); if (sida && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = sida; g.connect(p); p.connect(ut); } else g.connect(ut); return [t, g]; }
function ton(f0, f1, tid, vol, typ = 'sine', nar = 0, sida = 0, stig = .006) { const [t, g] = kedja(vol, tid, nar, stig, sida), o = c.createOscillator(); o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + tid); o.connect(g); o.start(t); o.stop(t + tid + .03); }
function sus(f0, f1, tid, vol, q = .8, nar = 0, typ = 'bandpass', stig = .004, sida = 0) { const [t, g] = kedja(vol, tid, nar, stig, sida), s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = brus; s.loop = true; b.type = typ; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + tid); s.connect(b); b.connect(g); s.start(t, R() * 2.5); s.stop(t + tid + .03); }

const FX = {
  steg(y) { if (y === 'vatten') return; const v = .8 + R() * .4; if (y === 'grus') { sus(2300 * v, 1500, .07, .11, .7); sus(3800 * v, 2600, .05, .05, 1, .035); } else if (y === 'tra') { ton(150 * v, 95, .07, .13); sus(700 * v, 400, .05, .06, 1.2); } else sus(900 * v, 420, .075, .05, .6); },
  grav() { sus(1500, 500, .16, .3, .7); ton(120, 60, .1, .2); sus(2600, 1300, .12, .1, .6, .1); }, sa() { for (let i = 0; i < 4; i++) sus(4200 + R() * 1600, 3000, .03, .06, 2, i * .035); }, vattna() { sus(1700, 2600, .34, .13, .8, 0, 'bandpass', .06); for (let i = 0; i < 4; i++) ton(700 + R() * 700, 1200 + R() * 500, .05, .025, 'sine', .08 + i * .06); },
  skord() { sus(1300, 2600, .09, .15, .9); ton(300, 620, .1, .14, 'triangle', .04); }, hugg() { ton(210, 85, .09, .4, 'triangle'); sus(1700, 600, .07, .4, .9); sus(420, 260, .16, .2, 2); }, knak() { for (let i = 0; i < 9; i++) sus(500 + R() * 900, 300, .05, .1 + i * .016, 3, i * .085 + R() * .04); sus(900, 2400, .8, .12, .5, .15, 'bandpass', .6); }, duns() { ton(95, 38, .4, .6); sus(500, 140, .45, .4, .5, 0, 'lowpass'); sus(2200, 900, .5, .14, .5, .03); },
  kast() { sus(900, 2600, .22, .1, 1.4, 0, 'bandpass', .08); }, plask() { sus(1500, 500, .22, .22, .7); ton(420, 900, .09, .07, 'sine', .04); }, napp() { ton(520, 1050, .08, .2); ton(480, 980, .08, .2, 'sine', .13); sus(1300, 600, .15, .14, .8); }, veva() { for (let i = 0; i < 3; i++) sus(3100, 2700, .018, .12, 5, i * .034); }, brast() { sus(5200, 1500, .08, .3, 1); ton(1300, 240, .16, .12, 'triangle'); }, fangst() { ton(523, 525, .13, .13, 'triangle'); ton(659, 661, .13, .13, 'triangle', .1); ton(784, 787, .32, .14, 'triangle', .2); },
  lyft() { sus(900, 500, .1, .12, 1); ton(140, 190, .1, .12, 'triangle', .03); }, lagg() { ton(150, 70, .16, .4, 'triangle'); sus(700, 300, .12, .22, 1.4); ton(210, 120, .07, .16, 'triangle', .09); },
  plums() { ton(190, 60, .22, .4); sus(1100, 320, .5, .42, .6, .03); sus(3200, 1500, .6, .16, .6, .1); for (let i = 0; i < 5; i++) ton(500 + R() * 500, 1000 + R() * 500, .06, .04, 'sine', .3 + i * .08); }, simtag() { sus(800, 1500, .26, .1, .8, 0, 'bandpass', .09); },
  stek() { sus(4600, 5200, .5, .09, .5, 0, 'highpass', .08); for (let i = 0; i < 6; i++) sus(3000 + R() * 3000, 2500, .02, .1, 2, R() * .45); }, at() { for (let i = 0; i < 3; i++) { sus(1500 + R() * 700, 700, .07, .16, 1.6, i * .2); ton(180, 130, .05, .08, 'triangle', i * .2 + .02); } ton(523, 525, .12, .08, 'triangle', .68); ton(659, 661, .2, .08, 'triangle', .78); },
  koppla() { ton(330, 120, .07, .34, 'square'); sus(2600, 900, .06, .3, 1.6); ton(190, 80, .14, .34, 'triangle', .07); sus(1500, 700, .05, .16, 2, .16); }, lossa() { sus(2200, 1200, .05, .2, 2); ton(260, 420, .06, .16, 'square', .05); ton(130, 60, .14, .26, 'triangle', .12); },
  grind() { for (let i = 0; i < 5; i++) ton(520 + i * 34, 560 + i * 40, .06, .016, 'sawtooth', i * .055); ton(170, 90, .08, .12, 'triangle', .3); },
  dorr() { sus(700, 380, .09, .16, 2.4); for (let i = 0; i < 4; i++) ton(300 + i * 26, 330 + i * 30, .05, .022, 'sawtooth', .05 + i * .045); ton(120, 62, .1, .26, 'sine', .25); }, kyl() { ton(130, 80, .09, .22); sus(600, 1100, .1, .08, 1); }, ved() { for (let i = 0; i < 4; i++) { ton(230 + R() * 170, 140, .06, .16, 'triangle', i * .075 + R() * .02); sus(1100, 600, .04, .1, 1.5, i * .075); } }, tand() { sus(4200, 2600, .22, .16, .9); sus(320, 620, .9, .24, .5, .2, 'lowpass', .5); }, loyly() { sus(5200, 2900, 1.7, .26, .5, 0, 'highpass', .05); sus(1400, 700, .9, .1, .6); },
  start(id) { const f = id === 'K01' ? 60 : 46; for (let i = 0; i < 4; i++) ton(f * 1.5, f, .09, .16, 'sawtooth', i * .1); }, klick() { ton(620, 480, .035, .06, 'triangle'); }, morgon() { ton(392, 393, .4, .07, 'triangle'); ton(523, 524, .4, .07, 'triangle', .16); ton(659, 660, .7, .07, 'triangle', .32); },
};
const FAGLAR = [
  (v, s) => { const f = 4700 + R() * 500, n = 3 + (R() * 3 | 0); for (let i = 0; i < n; i++) { ton(f, f * .98, .1, v, 'sine', i * .3, s, .02); ton(f * .76, f * .75, .13, v, 'sine', i * .3 + .13, s, .02); } }, // talgoxe
  (v, s) => { let t = 0; for (let i = 0; i < 11; i++) { const f = 4800 - i * 210; ton(f, f * .74, .06, v, 'sine', t, s, .008); t += .085 - i * .002; } ton(2600, 4300, .09, v * 1.2, 'sine', t + .02, s, .01); ton(4300, 2300, .13, v * 1.2, 'sine', t + .12, s, .01); }, // bofink
  (v, s) => { let t = 0; for (let i = 0; i < 5; i++) { const f = 1750 + R() * 1100, l = .16 + R() * .2; ton(f, f * (R() < .5 ? 1.18 : .86), l, v, 'sine', t, s, .04); t += l + .03 + R() * .07; } for (let i = 0; i < 4; i++) ton(4200 + R() * 1600, 5000, .035, v * .4, 'sine', t + i * .045, s); }, // koltrast
];
const mas = (v, s) => { for (let i = 0; i < 3 + R() * 2; i++) { ton(1500, 930, .24, v * .55, 'sawtooth', i * .32, s, .03); ton(1510, 950, .24, v, 'sine', i * .32, s, .03); } };
const uggla = (v, s) => { ton(430, 400, .75, v, 'sine', 0, s, .12); for (let i = 0; i < 5; i++) ton(410, 400, .1, v * .7, 'sine', 1.7 + i * .12, s, .03); ton(440, 385, 1, v, 'sine', 2.35, s, .15); };
const syrsa = (v, s) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) ton(4350, 4300, .018, v, 'sine', i * .19 + j * .027, s, .004); };
const mot0 = (p, v, t = .12) => p.setTargetAtTime(v, c.currentTime, t);

export const ljud = {
  get pa() { return pa; }, get ctx() { return c; }, get ut() { return ut; },
  borja() { for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, starta, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : pa && c.resume(); }); },
  vaxla() { pa = !pa; try { localStorage.setItem(NYCKEL, pa ? '1' : '0'); } catch { } if (pa) { starta(); this.fx('klick'); } else c?.suspend(); return pa; },
  slut() { pa = false; c?.suspend(); }, // när en annan flik har tagit över
  fx(n, a) { if (spelar()) FX[n]?.(a); },
  motor(id, fart = 0, klipper = false) {
    if (!c) return; if (!id) { mot0(mot.v.gain, 0, .1); mot0(mot.wg.gain, 0, .1); return; } const k = id === 'K04', f = k ? 58 + fart * 12 - (klipper ? 5 : 0) : 42 + fart * 74; mot0(mot.a.frequency, f, .08); mot0(mot.b.frequency, f / 2, .08); mot0(mot.h.frequency, f / (k ? 2 : 4), .08); mot0(mot.f.frequency, (k ? 420 : 300) + fart * (k ? 160 : 900), .08); mot0(mot.v.gain, (k ? .08 : .07) + fart * .06, .1); mot0(mot.wf.frequency, klipper ? 1250 : 900, .1); mot0(mot.wg.gain, k ? (klipper ? .16 : .05) : fart * .025, .08);
  },
  varld({ ute, vatten = 0, skog = 0, morker = 0, eld = 0, motor = false, regn = 0 }) { // det som hörs hela tiden; anropas varje bildruta
    if (!spelar()) return; const t = performance.now() / 1000; if (t - sist < .12) return; const d = Math.min(1, t - sist); sist = t; const w = ute ? 1 : .12, m = motor ? .45 : 1;
    mot0(lager.vatten, vatten * .4 * w * m, .5); mot0(lager.krus, vatten * vatten * .05 * w * m, .5); mot0(lager.vind, (ute ? .11 + skog * .09 : .015) * m, .8); mot0(lager.eld, eld * .28, .3); mot0(lager.regn, regn * (ute ? .13 : .025) * m, .8); mot0(lager.tak, regn * (ute ? .05 : .16) * m, .8); if (!ute && regn > .3 && R() < .5) ton(900 + R() * 900, 500, .025, .02 * regn, 'triangle', R() * .1);
    if (eld && (knaster -= d) < 0) { knaster = .06 + R() * .5; sus(1400 + R() * 2800, 900, .012 + R() * .025, eld * (.05 + R() * .16), 1.5, 0, 'bandpass', .001); }
    if ((fagel -= d) < 0 && morker < .35 && regn < .3) { fagel = 2.5 + R() * 6.5; const v = (.025 + R() * .055) * (ute ? 1 : .2) * m, s = R() * 1.6 - .8; if (vatten > .35 && R() < .4) mas(v * .8, s); else FAGLAR[R() * FAGLAR.length | 0](v, s); }
    if ((natt -= d) < 0 && morker > .5 && regn < .3) { natt = 1.1 + R() * 2.2; if (ute && skog > .3 && R() < .05) uggla(.05, R() - .5); else if (ute) syrsa(.02 + R() * .02, R() * 1.4 - .7); }
  },
};
