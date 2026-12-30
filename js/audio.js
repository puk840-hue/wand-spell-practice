// 소리: 배경음악·효과음·주문 목소리를 따로 섞는다. 브라우저 규칙 때문에 화면을 한 번 누른 뒤부터 소리가 난다.
import { store } from './store.js';
import { lang } from './lang.js';

const at = f => new URL(`../assets/sound/${f}.mp3`, import.meta.url).href;
const LOOP = { theme: 85.282, study: 60.35, quest: 67.4 };          // 한 바퀴 길이(초). 파일 끝의 여운은 다음 바퀴와 겹친다
const FIRST = { music: .55, fx: .85, voice: 1, mute: false, who: 'w', cast: true };
export const mix = { ...FIRST, ...store.get('mix', {}) };   // who: w·m(마법사 목소리), me(내 녹음)
for (const k of ['music', 'fx', 'voice']) if (!(mix[k] >= 0 && mix[k] <= 1)) mix[k] = FIRST[k];
let ac = null, master, bus = {}, room, tune = null, want = null, ducked = {}, talking = null, amb = null, wantAmb = null;

const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
const glide = (p, v, t = .25) => { const n = ac.currentTime; p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(v, n + t); };
function hall(sec = 1.9) {          // 돌로 된 방의 울림
  const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let s = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 * (1 - t) + .06; s += ((Math.random() * 2 - 1) - s) * k; x[i] = s * Math.exp(-6.2 * t) * Math.min(1, i / (ac.sampleRate * .012)); } }
  const v = ac.createConvolver(); v.buffer = b; return v;
}
function apply(t = .2) {
  if (!ac) return; glide(master.gain, mix.mute ? 0 : 1, t); const d = Math.min(1, ...Object.values(ducked));
  glide(bus.music.gain, mix.music * mix.music * 1.9 * d, Math.max(t, .35)); glide(bus.fx.gain, mix.fx * mix.fx * 1.2, t); glide(bus.voice.gain, mix.voice * mix.voice * 1.3, t);
}
export function unlock() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -9; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .18; comp.connect(ac.destination);
      master = gain(1, comp); room = hall(); room.connect(gain(.9, master)); for (const k of ['music', 'fx', 'voice']) bus[k] = gain(0, master); apply(.01);
      for (const k of ['armed', 'miss', 'tap', 'page', 'swing', 'star', 'solve']) load(k);
    }
    if (ac.state !== 'running') ac.resume();
    if (want && !tune) music(want); if (wantAmb && !amb) ambience(wantAmb);
  } catch {}
}
export const ready = () => !!ac && ac.state === 'running';
export const context = () => { unlock(); return ac; };
export function setMix(o) { Object.assign(mix, o); store.set('mix', mix); session(); apply(); }
// 아이폰은 무음 모드이면 웹의 소리를 막는다. 소리를 켜고 들어온 사람에게는 들려준다. 마이크를 쓰는 동안(mic)과 소리를 껐을 때는 기기에 맡긴다
let mic = false;
export function session(on = mic) { mic = on; const s = navigator.audioSession, k = mic || mix.mute ? 'auto' : 'playback'; try { if (s && s.type !== k) s.type = k; } catch {} }
export function duck(who, v) { if (v === undefined) delete ducked[who]; else ducked[who] = v; apply(.25); }      // 말하거나 듣는 동안 음악을 낮춘다
// 받은 소리는 최근에 쓴 것만 갖고 있는다. 자주 쓰는 소리와 배경음악은 버리지 않는다
const bufs = new Map(), MANY = 90, KEEP = ['armed', 'miss', 'tap', 'page', 'swing', 'star', 'solve', 'coins'], needed = k => KEEP.includes(k) || k in LOOP || k.startsWith('amb_');
export function load(f) {
  if (!ac) return Promise.resolve(null); const had = bufs.get(f); if (had) { bufs.delete(f); bufs.set(f, had); return had; }
  const p = fetch(at(f)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => { if (bufs.get(f) === p) bufs.delete(f); return null; });
  bufs.set(f, p); if (bufs.size > MANY) for (const k of bufs.keys()) if (!needed(k)) { bufs.delete(k); break; } return p;
}
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });

/* ---------- 효과음 ---------- */
const alive = new Set();
export async function sfx(id, o = {}) {
  if (!ac || mix.mute || !mix.fx) return; const b = await load(id); if (!b) return;
  const s = ac.createBufferSource(), g = gain(o.vol ?? 1, bus.fx); s.buffer = b; s.playbackRate.value = o.rate || 1; s.connect(g); s.start(ac.currentTime + (o.wait || 0)); const h = { s, g, id }; alive.add(h); s.onended = () => alive.delete(h); return h;
}
export function hush(t = .25) { for (const h of alive) if (h.s.buffer?.duration > 1.2) { glide(h.g.gain, 0, t); h.s.stop(ac.currentTime + t + .02); } }     // 화면을 옮길 때 긴 소리를 줄인다

/* ---------- 배경음악 ---------- */
export async function music(name) {
  want = name; if (!ac) return; if (tune?.name === name) return;
  const old = tune; tune = null; if (old) { clearTimeout(old.next); glide(old.g.gain, 0, 1.6); setTimeout(() => { old.src.forEach(s => { try { s.stop(); } catch {} }); if (want !== old.name) bufs.delete(old.name); }, 1800); }
  if (!name) return; const me = tune = { name, g: gain(0, bus.music), src: [] }, b = await load(name); if (tune !== me) return; if (!b) { tune = null; return; }          // 받지 못했으면 다음에 누를 때 다시 받는다(unlock)
  const L = LOOP[name], turn = t => { const s = ac.createBufferSource(); s.buffer = b; s.connect(me.g); s.start(t); me.src = [...me.src.slice(-1), s]; const plan = () => { if (tune !== me) return; const left = t + L - ac.currentTime; if (left < 4) turn(t + L); else me.next = setTimeout(plan, Math.max(500, (left - 3) * 1000)); }; plan(); };
  glide(me.g.gain, 1, old ? 2 : 1.2); turn(ac.currentTime + (old ? .5 : .05));
}
/* ---------- 장소의 소리(불·바람·물방울) ---------- */
export async function ambience(name, vol = .5) {
  wantAmb = name; if (!ac || amb?.name === name) return; const old = amb; amb = null; if (old) { glide(old.g.gain, 0, .8); setTimeout(() => { try { old.s?.stop(); } catch {} }, 900); }
  if (!name) return; const me = amb = { name, g: gain(0, bus.fx) }, b = await load(name); if (amb !== me) return; if (!b) { amb = null; return; } const s = me.s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + Math.floor(b.duration); s.connect(me.g); s.start(0, .1); glide(me.g.gain, vol, 1.2);
}
export const ambVol = v => { if (amb) glide(amb.g.gain, v, .8); };

/* ---------- 주문 목소리 ---------- */
export const file = (id, who) => `voice/${lang === 'en' ? 'en/' : ''}${id}_${who}`;          // 목소리 파일은 언어마다 따로 있다
let mine = async () => null; export const setMine = f => { mine = f; };       // 녹음한 목소리를 찾아 주는 함수(record.js)
export const talkingNow = () => !!talking;
const cut = () => { if (talking) { const t = talking; talking = null; try { t.s.stop(); } catch {} t.end(); } };
let turn = 0;          // 말하기를 부른 차례. 목소리를 받는 사이에 다른 말을 시키거나 화면을 옮기면 앞의 말은 나오지 않는다
export function shut() { turn++; cut(); }
// 주문을 말한다. 길이(초)를 돌려준다. 파일이 없으면 0, 말하기 전에 그만두었으면 null. 녹음이 없는 주문은 마법사 목소리로 대신한다
// 남자 목소리가 없는 주문(주문책에만 있는 주문)은 여자 목소리로 말한다. who: 'wizard'면 녹음 대신 마법사 목소리만 쓴다
export async function say(id, o = {}) {
  unlock(); if (!ac) { o.done?.(); return 0; } shut(); const me = turn, who = o.who || mix.who, m = who === 'm' || (who === 'wizard' && mix.who === 'm'), b = (who === 'me' && await mine(id, ac)) || (m && await load(file(id, 'm'))) || await load(file(id, 'w')); if (me !== turn) return null; if (!b) { o.done?.(); return 0; }
  return speak(b, o);
}
function speak(b, o) {
  cut(); const s = ac.createBufferSource(), dry = gain(1, bus.voice), wet = gain(o.wet ?? .3, room); s.buffer = b; s.connect(dry); const send = gain(1, wet); s.connect(send); send.gain.value = Math.max(.01, mix.voice * mix.voice * 1.3);
  const d = b.duration; talking = { s, end() { duck('talk'); o.done?.(); } }; const me = talking; s.onended = () => { if (talking === me) { talking = null; me.end(); } }; duck('talk', .4); s.start(ac.currentTime + (o.wait || 0)); o.start?.(); return d;
}
