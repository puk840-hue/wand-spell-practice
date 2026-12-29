import { SPELLS, byId } from './spells.js';
import { judge, classify, PASS } from './judge.js';
import { Voice, matchVoice, learn } from './voice.js';
import { ColorTracker, FingerTracker, Smooth } from './tracker.js';
import { Caster } from './caster.js';
import { Effects, glow, clamp, io } from './effects.js';
import * as A from './audio.js';
import * as R from './record.js';
import { MISSIONS } from './missions.js';
import { SCENE } from './scenes.js';
import { my, setWand, get, PARTS, PRESETS } from './wand.js';
import { store } from './store.js';
import { S, inp, ready, voiceOn, mission, acting } from './state.js';
import { find } from './lore.js';
import { draw as deal, ROUND, josa, ro } from './bank.js';
import { draw, drawMute, lit, recErr, sift, unfold } from './ui.js';

const $ = q => document.querySelector(q), Q = new URLSearchParams(location.search);
const cv = $('#stage'), cx = cv.getContext('2d'), cam = $('#cam'), panel = $('#panel'), veil = $('#veil');
const BEAM = ['stupefy', 'expelliarmus', 'incendio', 'aguamenti'], LINE = ['protego', 'stupefy'];
const LAND = { aguamenti: .5, incendio: .5, lumos: .4, wingardium: .6, alohomora: .8, reparo: .5, riddikulus: .45, revelio: .5, silencio: .5, patronum: 1.2 };   // 주문이 장면에 닿기까지 걸리는 시간(초)
const HUSHED = ['fire', 'boggart', 'scream', 'dementor'];          // 해결하면 장소의 소리도 멎는 미션
const VOICE_WAIT = 2800, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

let W = 1, H = 1, U = 1, last = 0, clock = 0, stage = null, veiled = 1, loadDim = 1, power = .5;
const fx = new Effects(), voice = new Voice(), smooth = new Smooth(), color = new ColorTracker(store.get('color', null));
let auto = null, pend = null, hover = null, pose = null, finger = null, tip = null, seenAt = 0, tail = [], wait = null, mark = null, drawing = null, vt = -1, chant = null, flash = null, gateAt = null, motes = [], prev = null;
const caster = new Caster({ armed() { voice.mark(); A.sfx('armed', { vol: .8 }); heard(''); S.soft = ''; }, start() { mark = null; A.sfx('swing', { vol: .5 }); }, end: onEnd });
const camOn = () => !!cam.srcObject, busy = () => !!(fx.now || pend || auto), ray = () => get(my, 'glow')[1];

/* ---------- 좌표 ---------- */
function size() {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  W = Math.max(1, r.width); H = Math.max(1, r.height); U = Math.min(W, H); cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); stage?.size(W, H); setGate();
}
const guideBox = () => { const s = U * .64; return { x: W / 2 - s / 2, y: H * .53 - s / 2, s }; };
const inBox = (p, b) => ({ x: b.x + p.x / 100 * b.s, y: b.y + p.y / 100 * b.s });
const cover = () => { const k = Math.max(W / cam.videoWidth, H / cam.videoHeight); return { w: cam.videoWidth * k, h: cam.videoHeight * k }; };
const toStage = p => { const c = cover(); return { x: (W / 2 + (p.x - .5) * c.w) / U, y: (H / 2 + (p.y - .5) * c.h) / U }; };
const toVideo = (x, y) => { const c = cover(); return { x: (x - W / 2) / c.w + .5, y: (y - H / 2) / c.h + .5 }; };
const goal = () => { const [u, v] = mission().g; return stage?.now ? stage.pic(u, v) : { x: W * u, y: H * (1 - v) }; };
function setGate() {
  if (S.view === 'practice') { const p = inBox(S.spell.pts[0], guideBox()); caster.gate = { x: p.x / U, y: p.y / U, r: S.step === 'solo' ? .11 : .08 }; } else caster.gate = null;
}

/* ---------- 장소: 방, 음악, 둘레의 소리 ---------- */
const roomOf = () => S.view === 'intro' ? 'gate' : S.view === 'home' || S.view === 'quiz' ? 'great' : S.view === 'mission' ? SCENE[mission().id].room : 'hall';
function place() {
  const r = roomOf(); if (stage && stage.want !== r) stage.enter(r).catch(e => { console.warn(r, e); });
  if (S.view === 'intro') return; const M = S.view === 'mission' && SCENE[mission().id];
  A.music(S.view === 'home' ? 'theme' : M ? 'quest' : 'study'); A.ambience(M ? M.amb || 'amb_hall' : 'amb_hall', M?.amb ? .55 : .35);
  if (M && stage) { const n = SCENE[MISSIONS[(S.m + 1) % MISSIONS.length].id].room; setTimeout(() => stage.clip(n).catch(() => {}), 2500); }
}

/* ---------- 시전과 판정 ---------- */
function clear() { auto = pend = wait = mark = drawing = chant = null; S.res = null; S.soft = ''; caster.reset(); voice.reset(); setGate(); heard(''); }
function onEnd(pts) {
  const now = performance.now(); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (L < .25 || pts.length < 6) { S.soft = inp() === 'touch' ? '더 크게 그려 주세요.' : '더 크게 휘둘러 주세요.'; caster.pause(now, 300); return; }
  let good, near = null, idle = false;
  if (S.view === 'practice') { const j = judge(pts, S.spell.id); good = j.shape && j.dir; }
  else { near = classify(pts)[0]; good = near.d < PASS; idle = inp() !== 'touch' && (!good || LINE.includes(near.id)); }
  wait = { pts, near, idle, until: now + (!voiceOn() ? 0 : idle ? 500 : good ? VOICE_WAIT : 900) }; mark = { pts, ok: null };
  settle(now);
}
function settle(now) {
  if (!wait) return; const end = now >= wait.until;
  if (S.view === 'practice') settlePractice(now, end); else settleMission(now, end);
}
function done(ok, now, ms) { mark = { pts: wait.pts, ok, until: now + 2200 }; wait = null; caster.pause(now, ms); voice.reset(); if (!ok) A.sfx('miss', { vol: .7 }); draw(); }
function settlePractice(now, end) {
  const id = S.spell.id, v = voiceOn() ? matchVoice(voice.texts, id) : null;
  if (v && !v.ok && !end) return;
  const j = judge(wait.pts, id), move = j.shape && j.dir, ok = move && (!v || v.ok), said = voice.texts[voice.texts.length - 1] || '';
  let why = j.why;
  if (move && v && !v.ok) why = !said ? '주문이 들리지 않았어요. 휘두르는 동안 또렷하게 말하세요.' : v.best && v.best !== id ? `“${byId[v.best].kr}”${ro(byId[v.best].kr)} 들렸어요.` : '주문 발음을 알아듣지 못했어요.';
  S.res = { ...j, voice: v ? v.ok : null, said, why, ok };
  if (ok) { S.res.up = award(id, S.step === 'trace' ? 1 : j.score >= 85 && v ? 3 : 2); done(true, now, 600); cast(id); } else done(false, now, 1500);
}
function award(id, n) { if (n <= (S.stars[id] || 0)) return false; S.stars[id] = n; store.set('stars', S.stars); A.sfx('star', { wait: 1.6, vol: .7 }); return true; }
function settleMission(now, end) {
  const m = mission(), t = voice.texts, near = wait.near; let id;
  if (voiceOn()) {
    id = m.ans.find(a => matchVoice(t, a).ok) || matchVoice(t, m.ans[0]).best;
    if (!id) {
      if (!end) return;
      if (wait.idle && !t.length && tip) { wait = null; mark = null; voice.mark(); caster.rearm(tip, now); return; }
      S.note = t.length ? '주문 발음을 알아듣지 못했어요. 다시 또렷하게 말해 보세요.' : '주문이 들리지 않았어요. 휘두르는 동안 주문을 말하세요.'; return done(false, now, 1200);
    }
    const j = judge(wait.pts, id);
    if (!(j.shape && j.dir)) { S.note = `“${byId[id].kr}”${ro(byId[id].kr)} 들렸지만 주문이 나가지 않았어요. ${j.why}`; return done(false, now, 1200); }
  } else {
    if (wait.idle && tip) { wait = null; mark = null; caster.rearm(tip, now); return; }
    if (near.d >= PASS) { S.note = '알아볼 수 있는 주문 동작이 아니에요.'; return done(false, now, 1200); }
    id = near.id;
  }
  const hit = m.ans.includes(id);
  S.note = hit ? '' : m.wrong[id] || `${byId[id].kr} 주문은 제대로 나갔지만 상황은 그대로입니다.`;
  if (hit) S.fixing = true;
  done(true, now, 600); cast(id, true, hit);
}
/* ---------- 발동: 목소리가 먼저 나가고, 외침이 절정에 이를 때 효과가 터진다 ---------- */
const speaks = () => A.mix.cast && (S.mode !== 'adv' || S.view === 'quiz' || A.mix.castAdv);
const utter = (id, o = {}) => { voice.stop(); return A.say(id, { ...o, ...(byId[id] ? {} : { who: 'w' }), done() { voice.reset(); sync(); } }); };      // 주문책에만 있는 주문은 여자 목소리뿐이다
function cast(id, aimed, hit, quiet) {
  const p = pend = { id, aimed, hit, at: performance.now() + (quiet || !speaks() ? 0 : 1100) };
  if (p.at > performance.now() + 1) utter(id).then(d => { if (pend === p) p.at = performance.now() + Math.min(750, d * 550); });
}
function fire() {
  const { id, aimed, hit } = pend, o = pose ? { x: pose.x * U, y: pose.y * U } : { x: W / 2, y: H * .8 }, g = aimed ? goal() : target(id, o); pend = null;
  const known = byId[id]; toast(find[id].kr, known?.color || `rgb(${SPARK[find[id].cat]})`); if (known) A.sfx(id); if (hit) { S.mem.id = id; S.mem.at = LAND[id] ?? .7; }
  fx.play(known ? id : 'spark', o, known ? g : { x: W / 2, y: H * .42 }, () => { if (hit) solve(); mark = null; sync(); }, hit, SPARK[find[id].cat]);
}
const SPARK = { light: '255,236,170', elem: '255,150,70', fight: '255,96,72', guard: '120,190,255', dark: '110,255,140', heal: '150,255,205', move: '255,220,140', find: '160,225,255', change: '232,160,255', thing: '255,204,128', bind: '196,204,255', mind: '190,150,255', prank: '255,160,212', undo: '226,238,255' };
const target = (id, o) => BEAM.includes(id) ? { x: o.x < W / 2 ? W * .7 : W * .3, y: H * .34 } : { x: W / 2, y: H / 2 };
function solve() {
  const m = mission(), n = Math.max(1, { beg: 1, mid: 2, cam: 2, adv: 3 }[S.mode] - S.hint); S.fixing = false; S.fix = 1; A.sfx('solve', { vol: .8 });
  S.solved[m.id] = Math.max(S.solved[m.id] || 0, n); store.set('solved', S.solved); draw();
}
/* ---------- 초급: 보기에서 고르기 ---------- */
// 고른 주문의 동작을 화면 속 손이 대신 그린 뒤 발동한다. 목소리는 동작과 함께 시작한다
function perform(id, then) { fx.stop(); $('#toast').hidden = true; mark = null; auto = { s: byId[id], t: 0, d: demoLen(byId[id]) * .5, then }; A.sfx('swing', { vol: .5 }); if (speaks()) utter(id); }
function newQuiz() {
  const rest = SPELLS.filter(s => s.id !== S.q?.id), fresh = rest.filter(s => !S.stars[s.id]), a = pick(fresh.length ? fresh : rest);
  const near = rest.filter(s => s !== a && s.level === a.level), far = rest.filter(s => s !== a && s.level !== a.level);
  S.q = { id: a.id, type: S.q?.type === 'move' ? 'fx' : 'move', opts: shuffle([a, ...shuffle([...shuffle(near).slice(0, 2), pick(far)])]).map(s => s.id), out: [], ok: false, note: '' }; clock = 0; warm(a.id);
  if (S.q.type === 'fx') replay();
}
function replay() { const id = S.q.id, o = pose ? { x: pose.x * U, y: pose.y * U } : { x: W * .55, y: H * .6 }; fx.stop(); A.sfx(id); fx.play(id, o, target(id, o), () => { mark = null; }); }
function answer(id) {
  const q = S.q; if (auto || pend || q.ok) return;
  if (id !== q.id) { q.out.push(id); q.note = `${byId[id].kr}: ${byId[id].effect}. 다시 골라 보세요.`; A.sfx('miss', { vol: .7 }); draw(); return; }
  q.ok = true; q.note = ''; if (!S.stars[id]) award(id, 1); draw(); perform(id, () => cast(id, false, false, true));
}
function setOpts() {
  const m = mission(), a = pick(m.ans), bad = shuffle(Object.keys(m.wrong)).slice(0, 3);
  while (bad.length < 3) { const x = pick(SPELLS).id; if (!m.ans.includes(x) && !bad.includes(x)) bad.push(x); }
  S.opts = shuffle([a, ...bad]); S.out = [];
}
function choose(id) {
  if (busy() || S.fixing || S.fix) return; const m = mission(), hit = m.ans.includes(id); S.note = ''; if (hit) S.fixing = true; else S.out.push(id); draw();
  perform(id, () => { if (!hit) { S.note = m.wrong[id] || `${byId[id].kr} 주문은 제대로 나갔지만 상황은 그대로입니다.`; draw(); } cast(id, true, hit, true); });
}
/* ---------- 퀴즈 ---------- */
const now3 = () => S.z.list[S.z.i];
function quizStart(wrong) { fx.stop(); $('#toast').hidden = true; auto = pend = null; S.z = { on: 'play', list: deal(S.log.seen, { wrong, mute: A.mix.mute || !A.mix.voice }), i: 0, top: false }; quizShow(); }
function quizShow() { clock = 0; const q = now3(); draw(); for (const x of S.z.list.slice(S.z.i, S.z.i + 2)) if (x.t === 'hear') A.load(voiceOf(x.s)); if (byId[q.s]) A.load(q.s); if (q.t === 'hear') hear(q.s); toTop(); }
const narrow = () => innerWidth <= 820 && innerHeight > 500, toTop = () => { if (narrow()) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
function hear(id) { if (A.mix.mute) return tell('소리가 꺼져 있습니다. 위쪽 스피커 단추를 눌러 켜세요'); utter(id, { who: 'wizard' }).then(d => { if (!d) tell('목소리를 불러오지 못했습니다'); }); }
function quizPick(i) {
  const q = now3(); if (S.z.on !== 'play' || q.pick !== null || !q.opts[i]) return; q.pick = i; const ok = i === q.hit; S.log.seen[q.id] = ok ? 1 : 0; store.set('quiz', S.log); A.shut(); clock = 0; draw(); const nx = panel.querySelector('[data-act=znext]'); nx?.focus({ preventScroll: true }); if (narrow()) nx?.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
  if (ok) { A.sfx('star', { vol: .75 }); cast(q.s, false, false, q.t === 'hear'); } else A.sfx('miss', { vol: .7 });
}
function quizNext() {
  const Z = S.z; if (Z.on !== 'play' || now3().pick === null) return; fx.stop(); A.shut(); A.hush(); $('#toast').hidden = true; auto = pend = null; if (Z.i + 1 < ROUND) { Z.i++; return quizShow(); }
  const n = Z.list.filter(q => q.pick === q.hit).length; Z.top = S.log.rounds > 0 && n > S.log.best; S.log.best = Math.max(S.log.best, n); S.log.rounds++; store.set('quiz', S.log); Z.on = 'end'; draw(); A.sfx(n >= 7 ? 'solve' : 'page', { vol: .8 });
}
addEventListener('keydown', e => {
  if (S.view !== 'quiz' || S.z.on !== 'play' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const q = now3();
  if (/^[1-4]$/.test(e.key) && q.pick === null) { A.unlock(); quizPick(+e.key - 1); } else if (e.key === 'Enter' && q.pick !== null && !e.target.closest?.('button,a,input,select')) quizNext();
});
const voiceOf = id => `voice/${id}_${byId[id] && A.mix.who === 'm' ? 'm' : 'w'}`;
const warm = id => { A.load(id); A.load(`voice/${id}_${A.mix.who === 'm' ? 'm' : 'w'}`); };          // 곧 쓸 소리를 미리 받아 둔다
let toastT = 0;
function toast(text, col) { const t = $('#toast'); t.textContent = text; t.classList.toggle('long', text.length > 16); t.style.setProperty('--c', col); t.hidden = false; t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); toastT = performance.now() + 2100; }
function heard(t) { const h = $('#heard'); h.hidden = !t; h.textContent = t ? `들린 말: ${t}` : ''; }
const tell = (text, ms = 3600) => { flash = { text, until: performance.now() + ms }; };
voice.onheard = t => { heard(t); const mic = $('#mic'); if (mic) mic.textContent = `“${t}”`; if (wait) settle(performance.now()); };
voice.onfail = e => { S.voiceErr = e; sync(); draw(); };

/* ---------- 카메라와 입력 ---------- */
async function openCam(id) {
  S.err = ''; S.busy = '카메라를 켜는 중입니다.'; draw();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'Insecure' };
    closeCam(); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(id ? { deviceId: { exact: id } } : { facingMode: 'user' }), width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    if (S.mode !== 'cam' && S.mode !== 'adv') { s.getTracks().forEach(t => t.stop()); S.busy = ''; draw(); return; }      // 켜는 사이에 모드를 바꿨다
    cam.srcObject = s; S.cam = true; await cam.play();
    s.getVideoTracks()[0].onended = () => { closeCam(); S.ready = false; S.err = '카메라 연결이 끊겼습니다. 다시 켜 주세요.'; sync(); draw(); };
    S.cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); S.camId = s.getVideoTracks()[0].getSettings().deviceId;
    navigator.wakeLock?.request('screen').catch(() => {});
    if (inp() === 'finger') { if (!finger) { S.busy = '손 인식 기능을 내려받는 중입니다.'; draw(); const f = new FingerTracker(); await f.load(); finger = f; } S.ready = true; }
    else if (color.color) S.ready = true; else { S.calib = true; S.picked = null; }
  } catch (e) {
    const cams = { NotAllowedError: '카메라 사용이 막혀 있습니다. 주소창의 카메라 표시를 눌러 허용해 주세요.', NotFoundError: '연결된 카메라를 찾지 못했습니다.', NotReadableError: '다른 프로그램이 카메라를 쓰고 있습니다. 그 프로그램을 닫고 다시 켜 주세요.', Insecure: '카메라는 https 주소나 localhost에서만 켤 수 있습니다.' };
    S.err = cams[e?.name] || (camOn() ? '손 인식 기능을 내려받지 못했습니다. 인터넷 연결을 확인하거나 스티커 방식을 쓰세요.' : '카메라를 켜지 못했습니다.'); S.ready = false;
  }
  S.busy = ''; clear(); sync(); draw();
}
function closeCam() { cam.srcObject?.getTracks().forEach(t => { t.onended = null; t.stop(); }); cam.srcObject = null; S.cam = false; tip = null; tail = []; vt = -1; smooth.reset(); }
function sync() {
  const on = !document.hidden && voiceOn() && ready() && !S.calib && !S.rec && !A.talkingNow() && (acting() || S.view === 'setup' || !!fx.now); if (on) voice.start(); else voice.stop();
  A.duck('mic', on && S.view !== 'intro' ? .3 : undefined);          // 듣는 동안에는 음악을 줄인다
}
document.addEventListener('visibilitychange', sync);

const spot = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
cv.addEventListener('pointerdown', e => {
  A.unlock(); const p = spot(e); if (S.view === 'intro') { if (gateAt !== null) gateAt = Math.max(gateAt, 4.4); return; }
  if (S.calib && camOn()) { const v = toVideo(p.x, p.y); S.picked = color.pick(cam, v.x, v.y); draw(); return; }
  if (inp() !== 'touch' || !acting() || busy() || wait) return;
  cv.setPointerCapture(e.pointerId); voice.mark(); heard(''); S.soft = ''; mark = null; A.sfx('swing', { vol: .45 });
  tip = { x: p.x / U, y: p.y / U }; drawing = [{ ...tip, t: e.timeStamp }];
});
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { const p = spot(e); hover = { x: p.x / U, y: p.y / U }; }
  if (!drawing) return;
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(q); tip = { x: p.x / U, y: p.y / U }; drawing.push({ ...tip, t: q.timeStamp }); }
});
const lift = () => { if (!drawing) return; const p = drawing; drawing = null; onEnd(p); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', () => { drawing = null; });

/* ---------- 무대 위에 덧그리는 것 ---------- */
const line = (c, p, col, w) => { if (p.length < 2) return; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x, q.y)); c.stroke(); };
const px = p => p.map(q => ({ x: q.x * U, y: q.y * U }));
function trail(c, p, col = ray()) { const f = .9 + .1 * Math.sin(clock * 23); c.save(); c.globalCompositeOperation = 'lighter'; line(c, p, `rgba(${col},${.10 * f})`, U * .060); line(c, p, `rgba(${col},${.20 * f})`, U * .030); line(c, p, `rgba(${col},.55)`, U * .013); line(c, p, 'rgba(255,255,255,.85)', U * .005); c.restore(); }
function startDot(c, p, r, t) { const k = .5 + .5 * Math.sin(t * 4); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, r * (3.2 + k), '255,120,50', .75); glow(c, p.x, p.y, r * 1.5, '255,190,120', 1); c.restore(); c.strokeStyle = `rgba(255,176,96,${.9 - .5 * k})`; c.lineWidth = r * .18; c.beginPath(); c.arc(p.x, p.y, r * (1.5 + k * .7), 0, 7); c.stroke(); }
// 안내선: 공중에 뜬 금빛 가루처럼 그리고, 방향은 화살촉으로 알려 준다
function guide(c, s, b, faint) {
  const p = s.pts.map(q => inBox(q, b)), k = b.s / 100, a = faint ? .55 : 1; line(c, p, `rgba(10,5,2,${.42 * a})`, k * 7.5); c.save(); c.globalCompositeOperation = 'lighter'; line(c, p, `rgba(255,196,96,${.13 * a})`, k * 7); line(c, p, `rgba(255,214,140,${.42 * a})`, k * 2.6); line(c, p, `rgba(255,244,214,${.5 * a})`, k * .8);
  for (let i = 0; i < p.length; i += 2) { const q = Math.sin(i * 12.9) * 43758.5, u = q - Math.floor(q), v = Math.sin(i * 7.3 + clock * 1.7); glow(c, p[i].x + (u - .5) * k * 5, p[i].y + v * k * 2, k * (.7 + u), '255,224,160', a * (.35 + .35 * v)); } c.restore();
  const n = Math.max(2, Math.round(s.pts.length / 26)); c.fillStyle = `rgba(255,240,208,${.55 + .4 * a})`; c.strokeStyle = 'rgba(60,32,8,.75)'; c.lineWidth = k * .5;
  for (let i = 1; i <= n; i++) { const j = Math.min(p.length - 2, Math.round(i / (n + .35) * p.length)), z = Math.atan2(p[j + 1].y - p[j - 1].y, p[j + 1].x - p[j - 1].x); c.save(); c.translate(p[j].x, p[j].y); c.rotate(z); c.beginPath(); c.moveTo(k * 4.2, 0); c.lineTo(-k * 3, -k * 3.4); c.lineTo(-k * 1.3, 0); c.lineTo(-k * 3, k * 3.4); c.closePath(); c.fill(); c.stroke(); c.restore(); }
}
const demoLen = s => { let L = 0; for (let i = 1; i < s.pts.length; i++) L += Math.hypot(s.pts[i].x - s.pts[i - 1].x, s.pts[i].y - s.pts[i - 1].y); return clamp(L / 88, 1.3, 3.6); };
function along(s, b, z) { const p = s.pts.map(e => inBox(e, b)), n = clamp(z) * (p.length - 1), i = Math.floor(n), e = p[Math.min(p.length - 1, i + 1)], a = { x: p[i].x + (e.x - p[i].x) * (n - i), y: p[i].y + (e.y - p[i].y) * (n - i) }; return { z: clamp(z), a, line: [...p.slice(0, i + 1), a] }; }
const swing = f => { f = clamp(f); return f * f * (3 - 2 * f) * .5 + f * .5; };
function demoAt(s, b, t) { const d = demoLen(s); return along(s, b, swing(((t % (d + 1.5)) - .5) / d)); }
function demo(c, s, b, t, q) { guide(c, s, b, true); startDot(c, inBox(s.pts[0], b), b.s * .024, t); trail(c, q.line); }
function mirror(x, y, w, h) {
  const k = Math.max(w / cam.videoWidth, h / cam.videoHeight), vw = cam.videoWidth * k, vh = cam.videoHeight * k;
  cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); cx.translate(x + w / 2, y + h / 2); cx.scale(-1, 1); cx.drawImage(cam, -vw / 2, -vh / 2, vw, vh); cx.restore();
}
function track(now) {
  if (!camOn() || !cam.videoWidth || inp() === 'touch' || cam.currentTime === vt) return false;
  vt = cam.currentTime; const r = inp() === 'finger' ? finger?.update(cam, now) : color.color && color.update(cam);
  if (r) { if (now - seenAt > 400) smooth.reset(); tip = smooth.push(toStage(r)); seenAt = now; tail.push({ ...tip, t: now }); } else if (now - seenAt > 250) { tip = null; }
  tail = tail.filter(q => now - q.t < 260); return true;
}
function say(t) { const e = $('#status'); if (e.textContent !== t) e.textContent = t; }
function status(now) {
  if (S.view === 'intro') return ''; if (S.busy) return S.busy; if (S.calib) return S.picked ? '동그라미가 스티커를 따라오는지 확인하세요' : '화면에서 지팡이 끝 스티커를 눌러 주세요';
  if (flash) { if (now < flash.until) return flash.text; flash = null; }
  if (S.view === 'book' && S.open) return '모양이나 순서가 정확하지 않아 시범은 보여 주지 않습니다';
  if (S.view === 'practice' && S.step === 'demo') return ''; if (busy() || S.fix) return '';
  if (S.view === 'setup') return S.ready && camOn() ? (tip ? '지팡이 끝을 따라가고 있습니다' : '지팡이 끝이 보이지 않아요') : '';
  if (!acting()) return ''; if (wait) return wait.idle ? '' : '주문을 확인하고 있습니다';
  if (S.soft && caster.state !== 'cast') return S.soft;
  if (inp() === 'touch') return drawing ? '끝까지 그린 뒤 손을 떼세요' : S.view === 'mission' ? '화면에 주문 동작을 그리세요' : '주황 점에서 시작해 그리세요';
  if (caster.state === 'pause') return ''; if (!tip) return '지팡이 끝이 보이지 않아요';
  if (caster.state === 'cast') return '끝나면 그 자리에서 멈추세요'; if (caster.state === 'armed') return voiceOn() ? '지금 휘두르며 주문을 외치세요' : '지금 휘두르세요';
  return S.view === 'mission' ? '시작할 곳에서 지팡이를 잠깐 멈추세요' : '주황 점에 지팡이 끝을 대고 멈추세요';
}
const rest = () => { const s = my.hand === 'left' ? -1 : 1; return S.view === 'intro' ? { x: (W / 2 + Math.sin(clock * .45) * W * .26) / U, y: H * (.52 + .03 * Math.sin(clock * .9)) / U } : S.view === 'wand' ? { x: (W / 2 + s * U * .02) / U + Math.sin(clock * .8) * .01, y: H * .66 / U + Math.sin(clock * 1.3) * .008 } : { x: (W / 2 + s * U * .1) / U + Math.sin(clock * 1.1) * .012, y: H * .5 / U + Math.sin(clock * 1.7) * .012 }; };
// 지팡이 끝이 있어야 할 곳. 카메라나 손으로 그리는 점이 먼저고, 없으면 시범이나 쉬는 자세를 따른다
function aim(dt, shown) {
  const live = tip && (inp() !== 'touch' || drawing || wait || fx.now || pend), to = auto?.at ? auto.at : shown ? { x: shown.a.x / U, y: shown.a.y / U } : live ? tip : hover || rest();
  if (!pose) pose = { ...to }; const k = auto || shown || live ? 38 : 9, f = 1 - Math.exp(-dt * k); pose = { x: pose.x + (to.x - pose.x) * f, y: pose.y + (to.y - pose.y) * f }; return live;
}
// 지팡이 끝에서 떨어지는 빛 가루
function sprinkle(dt, p, rate) {
  const col = ray(); if (prev) { const n = rate * dt, m = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < m && motes.length < 160; i++) { const q = Math.random(); motes.push({ x: prev.x + (p.x - prev.x) * q, y: prev.y + (p.y - prev.y) * q, vx: (Math.random() - .5) * .10 * U + (p.x - prev.x) * .8, vy: (Math.random() - .3) * .08 * U + (p.y - prev.y) * .8, a: 0, l: .6 + Math.random() * .8, r: (.002 + Math.random() * .0045) * U }); } } prev = { ...p };
  if (!motes.length) return; cx.save(); cx.globalCompositeOperation = 'lighter'; for (const q of motes) { q.a += dt; q.vy += .16 * U * dt; q.vx *= 1 - 1.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const z = 1 - q.a / q.l; if (z > 0) { glow(cx, q.x, q.y, q.r * 2.6, col, z * .7); glow(cx, q.x, q.y, q.r, '255,255,255', z); } } cx.restore(); motes = motes.filter(q => q.a < q.l);
}

/* ---------- 첫 화면: 문이 열리고 안으로 들어간다 ---------- */
let tuned = false;
function gateStep(dt, o, P) {
  const t = gateAt, w = Math.min(W * .88, H * 1.1, 840), a = t === null ? 1 : 1 - io(t / .8), T = { name: 'title', x: W / 2, y: H * (W < H ? .27 : .29) - (1 - a) * U * .05, h: w * 453 / 1180 }; $('#intro').classList.toggle('gone', t !== null);
  if (a > .01) o.sprites.push({ ...T, x: T.x + (W / 2 - P.x) * .012, y: T.y + w * .016, a: a * .62, tint: [0, 0, 0] }, { ...T, f: clamp(P.x / W) * 4, a, lum: .62, lit: .55 });      // 그림자와 글자
  if (t === null) { if (stage?.now) veiled = Math.max(0, veiled - dt * .9); return; } gateAt += dt; const f = clamp((t - .5) / 3.05); o.door = io(f);
  if (stage && !calm) { stage.focus = [.5, .40]; stage.zoom = 1 + 1.7 * io((t - 1.3) / 3.6) ** 1.4; }
  if (!tuned && t > 2.1) { tuned = true; A.music('theme'); } veiled = Math.max(io((t - 3.6) / .95), 0); if (t >= 4.7) enterHall();
}
function enterHall() { gateAt = null; if (stage) { stage.zoom = 1; stage.focus = [.5, .5]; } veiled = 1; show('home'); size(); }
async function openGate(quiet) {
  if (gateAt !== null || !S.loaded) return; A.setMix({ mute: !!quiet }); drawMute(); A.unlock(); tuned = false; if (!quiet) await Promise.race([A.load('gate'), new Promise(r => setTimeout(r, 900))]);
  if (!stage?.now) return enterHall(); gateAt = 0; A.sfx('gate');
}

/* ---------- 한 장면 그리기 ---------- */
function step(now, dt) {
  clock += dt; const fresh = track(now), act = acting() && !busy();
  if (act && !wait && fresh) caster.feed(tip, now);
  if (wait) settle(now); if (pend && now >= pend.at) fire();
  if (inp() === 'touch' && tip && !drawing && !wait && !fx.now && !pend) tip = null;
  const live = camOn() && cam.videoWidth > 0, b = guideBox(), beg = S.mode === 'beg', c = cx;
  const glass = live && (S.calib || S.view === 'setup' || (S.look === 'mirror' && S.view === 'practice' && !beg && S.step !== 'demo'));   // 거울처럼 카메라를 크게 보여 줄 때

  if (auto) { auto.t += dt; const q = along(auto.s, b, swing((auto.t - .15) / auto.d)); auto.line = q.line; auto.at = { x: q.a.x / U, y: q.a.y / U }; }
  let shown = null, who = S.spell, t = clock;
  if (!busy() && !S.calib) {
    if (S.view === 'quiz') { const q = S.z.on === 'play' && now3(), sees = q && byId[q.s] && (q.pick === null ? q.t === 'move' : q.pick !== q.hit && ['move', 'shape', 'order'].includes(q.t)); if (sees) { who = byId[q.s]; shown = 1; } }
    else if (S.view === 'home') { who = SPELLS[(Math.floor(clock / 5) * 5 + 2) % 16]; t = clock % 5; shown = 1; }
    else if ((S.view === 'book' && !S.open) || (S.view === 'practice' && S.step === 'demo')) shown = 1;
    else if (S.view === 'practice' && beg && S.q?.type === 'move' && !S.q.ok) { who = byId[S.q.id]; shown = 1; }
    if (shown) shown = demoAt(who, b, t);
  }
  const moving = aim(dt, shown), P = { x: pose.x * U, y: pose.y * U }, casting = !!(auto || drawing || wait || pend || caster.state === 'cast');

  // 무대: 방, 불빛, 물건, 손
  const e = fx.step(W, H, dt, P), o = { tip: P, wand: my, lights: [], sprites: [], blaze: [], ex: 1, vig: .55 }, SC = S.view === 'mission' && SCENE[mission().id], inRoom = stage?.now && stage.now.name === stage.want; let over = null;
  power += ((casting ? 1.7 : shown ? 1.1 : S.view === 'intro' ? 1.5 : .65) - power) * (1 - Math.exp(-dt * 5)); const fl = 1 + .06 * Math.sin(clock * 13) + .05 * Math.sin(clock * 31);
  o.lights.push({ ...P, z: 1.15, col: ray(), pow: power * fl, ...(e?.tip ? { col: e.tip.col, pow: e.tip.pow, z: e.tip.z || 1.15 } : {}) });
  if (e) { o.ex = e.ex ?? 1; o.lights.push(...e.lights || []); }
  if (SC) {
    if (S.fixing) { if (fx.now && fx.now.t > S.mem.at) S.vis = Math.min(1, S.vis + dt / SC.d); } else if (S.fix) S.vis = Math.min(1, S.vis + dt / SC.d); if (S.vis > 0) S.mem.t = (S.mem.t || 0) + dt;
    if (inRoom && stage.now.name === SC.room) { over = SC.f(clock, S.vis, stage, S.mem); for (const k of ['w', 'clip', 'vines', 'door', 'key']) if (over[k] !== undefined) o[k] = over[k]; o.lights.push(...over.lights || []); o.sprites.push(...over.sprites || []); o.blaze.push(...over.blaze || []); noises(SC); }
  }
  if (e) { o.sprites.push(...e.sprites || []); o.blaze.push(...e.blaze || []); }
  veil.classList.toggle('dark', S.view === 'intro' && gateAt === null); if (S.view === 'intro') gateStep(dt, o, P); else veiled = Math.max(0, veiled - dt * 1.1);
  if (S.view === 'wand') o.show = { x: W / 2, y: H * .26, len: Math.min(W * .84, H * 1.2), rot: Math.PI / 2 - .10 };
  if (S.view === 'practice' && S.step === 'trace') o.ex *= .82; loadDim += ((inRoom || !stage?.now ? 1 : .2) - loadDim) * (1 - Math.exp(-dt * 7)); o.ex *= loadDim;
  if (stage && !glass) stage.frame(o, dt); veil.style.opacity = veiled; veil.hidden = veiled <= 0;

  c.clearRect(0, 0, W, H);
  if (glass) { mirror(0, 0, W, H); if (!S.calib && S.view !== 'setup') { c.fillStyle = 'rgba(14,8,4,.38)'; c.fillRect(0, 0, W, H); } }
  if (over && SC.over) SC.over(c, clock, S.vis, stage, W, H, U, over);
  if (shown) { demo(c, who, b, t, shown); if (who === S.spell && !chant) lit(shown.z); }
  else if (!S.calib && !busy()) {
    if (S.view === 'practice' && ready() && !beg) { if (S.step === 'trace') guide(c, S.spell, b); if (inp() !== 'touch' || !drawing) startDot(c, inBox(S.spell.pts[0], b), b.s * .028, clock); }
    if (S.view === 'mission' && S.hint >= 3 && !S.fix) { const z = U * .32, x = my.hand === 'left' ? W - z - U * .05 : U * .05, y = U * .10, d = { x: x + z * .16, y: y + z * .15, s: z * .68 }, h = byId[mission().ans[0]]; c.fillStyle = 'rgba(20,11,5,.80)'; c.beginPath(); c.roundRect(x, y, z, z, 6); c.fill(); c.strokeStyle = '#b8872f'; c.lineWidth = 2; c.stroke(); demo(c, h, d, clock, demoAt(h, d, clock)); }
  }
  if (chant) { const z = (now - chant.t0) / 1000 / chant.d; lit(z); if (z > 1.25) chant = null; }
  if (live && !glass && !beg && (S.view === 'mission' || S.view === 'practice')) {
    const A = cam.videoHeight / cam.videoWidth, m = U * .032, room = S.view === 'practice' ? Math.max((W - b.s) / 2 + b.s * .05 - m, (H * .47 - b.s / 2 - m) / A) : W,      // 안내선 옆이나 아래의 빈자리에 맞춘다
      w = Math.min(W * .26, 210, room), h = w * A, x = my.hand === 'left' ? W - w - m : m, y = H - h - m; c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 14; c.fillStyle = '#1a0f07'; c.fillRect(x - 5, y - 5, w + 10, h + 10); c.restore(); mirror(x, y, w, h); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#f3d488'); g.addColorStop(.45, '#8a5f1d'); g.addColorStop(.6, '#e2b75c'); g.addColorStop(1, '#6d4714'); c.strokeStyle = g; c.lineWidth = 5; c.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
    if (color.last && inp() === 'sticker' && tip) { c.strokeStyle = '#ff9a4d'; c.lineWidth = 2; c.beginPath(); c.arc(x + color.last.x * w, y + color.last.y * h, 7, 0, 7); c.stroke(); }
  }

  const on = ready() || S.calib;
  if (auto) trail(c, auto.line);
  else if (on && !fx.now && !beg) {
    if (mark && (mark.ok === null || now < mark.until)) trail(c, px(mark.pts), mark.ok === false ? '255,96,60' : mark.ok ? '160,255,200' : undefined); else if (drawing) trail(c, px(drawing)); else if (caster.state === 'cast') trail(c, px(caster.pts)); else if (inp() !== 'touch') line(c, px(tail), `rgba(${ray()},.4)`, U * .008);
  }
  fx.draw(c);
  const hide = S.calib || (glass && !tip) || S.view === 'setup'; if (!hide) sprinkle(dt, P, casting ? 90 : shown ? 46 : moving ? 24 : 7);
  if (tip && on && (inp() !== 'touch' || drawing)) {
    const x = tip.x * U, y = tip.y * U; if (!fx.now) tipGlow(c, x, y, 1.25);
    if (S.calib || S.view === 'setup') { c.strokeStyle = '#ff9a4d'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, U * .045, 0, 7); c.stroke(); }
    else if (act && caster.hold > .15 && caster.state !== 'cast' && !wait) { c.strokeStyle = caster.state === 'armed' ? '#a6ffcf' : '#ff9a4d'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, U * .04, -1.57, -1.57 + 6.283 * caster.hold); c.stroke(); }
  } else if (!fx.now && !hide) tipGlow(c, P.x, P.y, casting || shown ? 1.15 : .85);
  if (auto && auto.t > auto.d + .35) { const f = auto.then; auto = null; f(); }
  if (toastT && now > toastT) { $('#toast').hidden = true; toastT = 0; }
  say(status(now)); pictures();
}
function tipGlow(c, x, y, k) { const f = 1 + .06 * Math.sin(clock * 17) + .05 * Math.sin(clock * 29); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, U * .085 * k * f, ray(), .34); glow(c, x, y, U * .030 * k * f, ray(), .9); glow(c, x, y, U * .010 * k, '255,255,255', 1); c.restore(); }
// 장면에서 나는 소리: 되풀이되는 소리(사슬, 트롤)와 해결되는 순간의 소리
function noises(SC) {
  const m = S.mem; if (SC.beat) { const n = SC.beat(clock); if (m.beat !== undefined && n > m.beat && !S.fixing && !S.fix) A.sfx(SC.beatSnd, { vol: .8 }); m.beat = n; }
  m.said ||= {}; (SC.snd || []).forEach(([z, f], i) => { if (S.vis > z && !m.said[i]) { m.said[i] = 1; A.sfx(f); } });
  if (S.vis > .3 && !m.said.hush && HUSHED.includes(mission().id)) { m.said.hush = 1; A.ambience(null); }
}
// 지팡이 그림은 무대에서 한 장씩 그려 채운다
function pictures() { if (!stage?.thumb) return; for (const i of panel.querySelectorAll('img[data-wand]:not([src])')) { const w = i.dataset.wand === 'my' ? my : PRESETS[+i.dataset.wand], had = stage.kept?.(w), u = had || stage.thumb(w); if (u) i.src = u; if (!had) return; } }          // 그려 둔 것은 한꺼번에, 새 그림은 한 화면에 하나씩

/* ---------- 누르는 것들 ---------- */
function go() { fx.stop(); $('#toast').hidden = true; S.fixing = false; if (S.rec) R.cancel(); S.recNote = ''; A.shut(); A.hush(); clear(); motes = []; place(); sync(); draw(); }
function setMission(i) { S.m = i; S.hint = 0; S.fix = 0; S.vis = 0; S.mem = {}; S.note = ''; clock = 0; setOpts(); mission().ans.forEach(warm); go(); }
function show(v) { if (S.view === 'book' && v !== 'book') S.open = ''; S.view = v; S.sure = false; clock = 0; if (v === 'mission') return setMission(S.m); if (v === 'practice') { warm(S.spell.id); if (!ready() || S.step === 'quiz' || S.mode === 'beg') S.step = 'demo'; } go(); }
async function record(id) {
  if (S.rec) return; A.unlock(); S.recNote = ''; S.rec = id; A.shut(); sync(); draw(); const first = !R.have.size;
  try {
    const d = await R.record(id, v => { const e = $('#level'); if (e) e.style.transform = `scaleX(${v.toFixed(3)})`; });
    if (d) { if (first || A.mix.who !== 'me') A.setMix({ who: 'me', cast: true }); S.recNote = `${josa(byId[id].kr, ['을', '를'])} 녹음했습니다. 이제 시전할 때 이 목소리가 나갑니다.`; A.say(id, { who: 'me', done: sync }); }
  } catch (e) { S.recNote = recErr(e); }
  S.rec = null; sync(); draw();
}
const ACT = {
  open: () => openGate(false), hush: () => openGate(true),
  step(k) { S.step = k; clock = 0; go(); if (k === 'quiz') { newQuiz(); draw(); } },
  go(v) { show(v); if (v === 'practice' && S.mode === 'beg') ACT.step('quiz'); },
  mode(k) { if (k === S.mode) return; S.mode = k; store.set('mode', k); if (k === 'beg' || S.step === 'quiz') S.step = 'demo'; S.voiceErr = S.err = ''; S.sure = false; if ((k === 'beg' || k === 'mid') && S.cam) { closeCam(); S.ready = S.calib = false; } go(); },
  look(k) { S.look = k; store.set('look', k); draw(); }, pick(id) { S.open = ''; S.spell = byId[id]; store.set('spell', id); clock = 0; warm(id); A.sfx('page', { vol: .5 }); draw(); toTop(); },
  zstart: k => quizStart(k === 'wrong'), zpick: i => quizPick(+i), znext: quizNext, zhear: () => hear(now3().s),
  // 퀴즈 결과에서 주문책으로
  peek(id) { S.find = S.cat = ''; if (byId[id]) { S.spell = byId[id]; S.open = ''; store.set('spell', id); } else S.open = id; show('book'); if (S.open) panel.querySelector(`.lore[data-id="${id}"]`)?.scrollIntoView({ block: 'center' }); },
  answer, choose, replay, next() { fx.stop(); $('#toast').hidden = true; auto = pend = null; newQuiz(); draw(); }, remic() { S.voiceErr = ''; sync(); draw(); },
  preset(i) { setWand(PRESETS[i]); draw(); }, part(a) { const [k, v] = a.split(':'); setWand({ [k]: v }); draw(); },
  luck() { const o = {}; for (const k of ['wood', 'body', 'grip', 'metal', 'glow']) o[k] = pick(Object.keys(PARTS[k].list)); setWand(o); draw(); },
  trywand() { if (!busy()) perform('lumos', () => cast('lumos', false, false, true)); },
  spell(id) { S.spell = byId[id]; store.set('spell', id); S.step = 'demo'; clock = 0; warm(id); A.sfx('page', { vol: .5 }); go(); toTop(); },
  train() { S.view = 'practice'; ACT.spell(S.spell.id); },
  cam() { if (S.input === 'touch') { S.input = 'sticker'; store.set('input', S.input); } openCam(); },
  camoff() { closeCam(); S.ready = S.calib = false; go(); },
  input(k) { if (k === inp() && ready()) return; const on = camOn(); S.input = k; S.err = ''; store.set('input', k); S.calib = false; S.ready = false; if (k === 'touch') { closeCam(); go(); } else if (on) openCam(); else go(); },
  recal() { S.calib = true; S.picked = null; S.ready = false; go(); },
  color() { store.set('color', color.color); S.calib = false; S.ready = true; go(); },
  learn() { learn(S.res.said, S.spell.id); S.res = null; draw(); },
  show() { clear(); tip = inp() === 'touch' ? null : tip; cast(S.spell.id); },
  // 발음 듣기는 언제나 마법사 목소리로 들려준다(내 녹음은 녹음 칸에서 듣는다)
  speak(id) { if (id) return hear(id); if (A.mix.mute) return tell('소리가 꺼져 있습니다. 위쪽 스피커 단추를 눌러 켜세요'); utter(S.spell.id, { who: A.mix.who === 'm' ? 'm' : 'w' }).then(d => { if (d) chant = { t0: performance.now(), d }; else tell('목소리를 불러오지 못했습니다'); }); },
  who(k) { if (k === 'off') A.setMix({ cast: false }); else { A.setMix({ who: k, cast: true }); if (S.view === 'setup') utter(k === 'me' ? [...R.have][0] || 'lumos' : 'lumos'); } S.recNote = ''; draw(); },
  rec: record, recstop: () => R.stop(), recplay(id) { voice.stop(); A.say(id, { who: 'me', done: sync }); },
  async recwipe() { if (S.sure !== 'rec') { S.sure = 'rec'; draw(); return; } S.sure = false; await R.clear(); if (A.mix.who === 'me') A.setMix({ who: 'w' }); S.recNote = ''; draw(); },
  hint() { S.hint++; clock = S.hint > 2 ? 0 : clock; draw(); }, m(i) { A.sfx('page', { vol: .5 }); setMission(+i); },
  wipe() { if (S.sure !== 'all') { S.sure = 'all'; draw(); return; } S.sure = false; S.stars = {}; S.solved = {}; S.log = { seen: {}, best: 0, rounds: 0 }; S.z = { on: 'home', list: [], i: 0 }; store.set('stars', {}); store.set('solved', {}); store.set('quiz', S.log); draw(); },
};
const QUIET = ['open', 'hush', 'speak', 'rec', 'recplay', 'recstop', 'spell', 'pick', 'm', 'answer', 'choose', 'replay', 'zpick', 'zhear', 'peek'];      // 스스로 소리를 내는 단추
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; A.unlock(); const k = b.dataset.act; if (!['wipe', 'recwipe'].includes(k)) S.sure = false; if (!QUIET.includes(k)) A.sfx('tap', { vol: .55 }); ACT[k](b.dataset.arg);
});
panel.addEventListener('change', e => {
  const t = e.target; if (t.dataset.sel === 'cam') openCam(t.value); if (t.dataset.sel === 'cat') { S.cat = t.value; sift(); } if (t.dataset.chk === 'castAdv') A.setMix({ castAdv: t.checked }); if (t.dataset.vol && t.dataset.vol !== 'music') { if (t.dataset.vol === 'fx') A.sfx('tap'); else utter('lumos'); }
});
// 주문책에서 한 줄을 펼치면 다른 줄은 접는다. 시범은 정확한 주문만 보여 준다
panel.addEventListener('toggle', e => { const d = e.target; if (!d.classList?.contains('lore')) return; if (d.open) { const had = S.open; S.open = d.dataset.id; unfold(S.open); if (!had) panel.querySelector('.now')?.remove(); A.sfx('page', { vol: .5 }); } else if (S.open === d.dataset.id) S.open = ''; }, true);
panel.addEventListener('input', e => { const t = e.target; if (t.id === 'find') { S.find = t.value; return sift(); } if (!t.dataset.vol) return; t.style.setProperty('--v', t.value + '%'); A.unlock(); A.setMix({ [t.dataset.vol]: t.value / 100 }); });
$('#bar').addEventListener('click', e => {
  if (e.target.closest('#mute')) { A.unlock(); A.setMix({ mute: !A.mix.mute }); drawMute(); return; }
  const v = e.target.closest('[data-view]')?.dataset.view; if (!v || v === S.view) return; A.unlock(); A.sfx('page', { vol: .6 }); show(v);
});

/* ---------- 시작 ---------- */
// 3D를 쓸 수 없는 기기에서는 같은 그림을 평면으로 보여 준다(flat.js). 3D가 자꾸 끊기는 기기도 평면으로 넘긴다
let falls = 0;
async function build() {
  const load = async (file, name) => { const m = await import(file), old = $('#gl'), n = old.cloneNode(); old.replaceWith(n); const s = new m[name](n, Q.get('gl') === '1'); s.calm = calm; await s.load(); return s; };
  let s = null; if (Q.get('gl') !== '0' && falls < 3) try { s = await load('./stage3d.js', 'Stage'); } catch (e) { console.warn('3D 무대를 만들지 못했습니다', e); } s ||= await load('./flat.js', 'Flat');
  s.onheavy = () => { falls = 9; build().then(draw, console.warn); };
  s.onlost = () => { falls++; const again = () => document.hidden ? document.addEventListener('visibilitychange', again, { once: true }) : build().then(draw, console.warn); setTimeout(again, 400); };
  s.size(W, H); s.sprite('title'); await s.enter(roomOf()); stage = s; size(); s.enter(roomOf());
}
function opened(err) {
  S.loaded = true; const b = $('#intro [data-act=open]'); b.disabled = false; b.textContent = '문 열기'; $('#intro [data-act=hush]').disabled = false; if (err) { console.warn(err); $('#intro .note').textContent = '그림을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로 고침해 주세요.'; }
  if (stage) for (const r of ['great', 'hall']) stage.clip(r).catch(() => {});
}
function frame(now) { if (!stop) requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; step(now, dt); }
let stop = false; new ResizeObserver(size).observe(cv); size(); draw(); R.list().then(draw); requestAnimationFrame(frame); build().then(() => opened(), opened);
if (Q.has('test')) window.app = { S, A, R, fx, caster, show, go, ACT, get stage() { return stage; }, get pose() { return pose; }, get busy() { return busy(); }, hold() { stop = true; }, tick: (dt = 1 / 30) => step(performance.now(), dt), set clock(v) { clock = v; }, get clock() { return clock; }, set gateAt(v) { gateAt = v; }, get gateAt() { return gateAt; }, set hover(v) { hover = v; }, color };
