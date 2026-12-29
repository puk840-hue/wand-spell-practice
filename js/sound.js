// 짧은 효과음을 그 자리에서 합성한다
let ac, on = true;
export const setSound = v => { on = v; };
export const unlock = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} };
function tone(f0, f1, t, d, type = 'sine', v = .12) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d); }
function hiss(f0, f1, t, d, v = .18, q = 1) { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime + t; s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(f).connect(g).connect(ac.destination); s.start(n); }
const chime = (n, t = 0, v = .07) => n.forEach((f, i) => tone(f, f, t + i * .09, .7, 'triangle', v));
const S = {
  armed: () => tone(660, 880, 0, .12, 'sine', .05), miss: () => { tone(300, 180, 0, .25, 'triangle', .07); },
  protego: () => { hiss(400, 1800, 0, .8, .12); tone(220, 440, 0, 1.2, 'sine', .1); tone(1200, 300, 1.4, .3, 'square', .03); }, stupefy: () => { tone(1500, 120, 0, .4, 'sawtooth', .07); hiss(900, 120, .35, .7, .3); },
  lumos: () => chime([784, 1175, 1568]), expelliarmus: () => { tone(1200, 200, 0, .35, 'sawtooth', .06); hiss(600, 2600, .4, .6); }, wingardium: () => { chime([523, 659, 784, 1047, 1319]); hiss(500, 1500, 0, 2, .05); },
  incendio: () => { hiss(250, 700, 0, 2.8, .4, .6); }, aguamenti: () => { hiss(1200, 2600, 0, 2.8, .28, .7); }, arresto: () => { tone(900, 90, 0, 1.6, 'sine', .14); }, alohomora: () => { tone(900, 700, .1, .08, 'square', .04); tone(500, 380, .75, .12, 'square', .07); chime([880, 1109, 1319], .85); },
  locomotor: () => { tone(110, 180, 0, 2.6, 'triangle', .12); hiss(200, 300, 0, 2.8, .12); }, revelio: () => { hiss(300, 3000, 0, 1.6, .12); chime([659, 988, 1319], .5); }, silencio: () => { tone(420, 410, 0, .7, 'sawtooth', .05); hiss(2400, 200, .6, .9, .1); },
  reparo: () => { for (let i = 0; i < 7; i++) tone(1800 + i * 170, 1700 + i * 170, .4 + i * .22, .12, 'triangle', .05); chime([1047, 1568], 2.1); }, riddikulus: () => { tone(80, 60, 0, .9, 'sawtooth', .07); tone(300, 1400, 1, .15, 'square', .06); for (let i = 0; i < 6; i++) tone(500 + (i % 2) * 260, 620 + (i % 2) * 260, 1.3 + i * .22, .14, 'square', .03); },
  finite: () => { tone(700, 90, 0, 1.6, 'sine', .12); hiss(1500, 200, 1.6, 1, .2); }, patronum: () => { [262, 392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.003, i * .28, 4, 'sine', .055)); hiss(400, 1600, 0, 2.6, .06); },
};
export function sound(id) { if (!on || !ac) return; try { S[id]?.(); } catch {} }
