import { SPELLS, LEVELS, byId } from './spells.js';
import { judge, classify, PASS } from './judge.js';
import { Voice, matchVoice, learn } from './voice.js';
import { ColorTracker, FingerTracker, Smooth } from './tracker.js';
import { Caster } from './caster.js';
import { Effects, glow, clamp } from './effects.js';
import { sound, unlock, setSound } from './sound.js';
import { MISSIONS } from './missions.js';
import { store } from './store.js';

const $ = q => document.querySelector(q);
const cv = $('#stage'), cx = cv.getContext('2d'), cam = $('#cam'), panel = $('#panel');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BEAM = ['stupefy', 'expelliarmus', 'incendio', 'aguamenti'], LINE = ['protego', 'stupefy'];
const VOICE_WAIT = 2800;

let W = 1, H = 1, U = 1, last = 0, clock = 0;
const S = {
  view: 'practice', step: 'demo', spell: byId[store.get('spell', 'protego')] || SPELLS[0],
  input: store.get('input', 'sticker'), ready: false, calib: false, picked: null, busy: '', err: '',
  voice: store.get('voice', true), voiceErr: '', sound: store.get('sound', true),
  stars: store.get('stars', {}), solved: store.get('solved', {}),
  m: 0, hint: 0, fix: 0, fixing: false, note: '', res: null, soft: '',
};
S.m = Math.max(0, MISSIONS.findIndex(m => !S.solved[m.id]));
setSound(S.sound);

const fx = new Effects(), voice = new Voice(), smooth = new Smooth(), color = new ColorTracker(store.get('color', null));
let finger = null, tip = null, seenAt = 0, tail = [], wait = null, mark = null, drawing = null, vt = -1;
const caster = new Caster({ armed() { voice.mark(); sound('armed'); heard(''); S.soft = ''; }, start() { mark = null; }, end: onEnd });

const voiceOn = () => S.voice && Voice.supported && !S.voiceErr;
const mission = () => MISSIONS[S.m];
const acting = () => S.ready && !S.calib && ((S.view === 'practice' && S.step !== 'demo') || (S.view === 'mission' && S.fix === 0 && !S.fixing));
const camOn = () => !!cam.srcObject;

/* ---------- 좌표 ---------- */
function size() {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
  W = Math.max(1, r.width); H = Math.max(1, r.height); U = Math.min(W, H);
  cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); gate();
}
const guideBox = () => { const s = U * .64; return { x: W / 2 - s / 2, y: H * .53 - s / 2, s }; };
const inBox = (p, b) => ({ x: b.x + p.x / 100 * b.s, y: b.y + p.y / 100 * b.s });
const cover = () => { const k = Math.max(W / cam.videoWidth, H / cam.videoHeight); return { w: cam.videoWidth * k, h: cam.videoHeight * k }; };
const toStage = p => { const c = cover(); return { x: (W / 2 + (p.x - .5) * c.w) / U, y: (H / 2 + (p.y - .5) * c.h) / U }; };
const toVideo = (x, y) => { const c = cover(); return { x: (x - W / 2) / c.w + .5, y: (y - H / 2) / c.h + .5 }; };
const sceneK = () => Math.min(W / 600, H / 640);
const fromScene = ([x, y]) => ({ x: W / 2 + (x - 500) * sceneK(), y: H / 2 + (y - 320) * sceneK() });
function gate() {
  if (S.view === 'practice') { const p = inBox(S.spell.pts[0], guideBox()); caster.gate = { x: p.x / U, y: p.y / U, r: S.step === 'solo' ? .11 : .08 }; } else caster.gate = null;
}

/* ---------- 시전과 판정 ---------- */
function clear() { wait = null; mark = null; drawing = null; S.res = null; S.soft = ''; caster.reset(); voice.reset(); gate(); heard(''); }
function onEnd(pts) {
  const now = performance.now(); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (L < .25 || pts.length < 6) { S.soft = '더 크게 휘둘러 주세요.'; caster.pause(now, 300); return; }
  let good, near = null, idle = false;
  if (S.view === 'practice') { const j = judge(pts, S.spell.id); good = j.shape && j.dir; }
  else { near = classify(pts)[0]; good = near.d < PASS; idle = S.input !== 'touch' && (!good || LINE.includes(near.id)); }
  wait = { pts, near, idle, until: now + (!voiceOn() ? 0 : idle ? 500 : good ? VOICE_WAIT : 900) }; mark = { pts, ok: null };
  settle(now);
}
function settle(now) {
  if (!wait) return; const end = now >= wait.until;
  if (S.view === 'practice') settlePractice(now, end); else settleMission(now, end);
}
function done(ok, now, ms) { mark = { pts: wait.pts, ok, until: now + 2200 }; wait = null; caster.pause(now, ms); voice.reset(); if (!ok) sound('miss'); draw(); }
function settlePractice(now, end) {
  const id = S.spell.id, v = voiceOn() ? matchVoice(voice.texts, id) : null;
  if (v && !v.ok && !end) return;
  const j = judge(wait.pts, id), move = j.shape && j.dir, ok = move && (!v || v.ok), said = voice.texts[voice.texts.length - 1] || '';
  let why = j.why;
  if (move && v && !v.ok) why = !said ? '주문이 들리지 않았어요. 휘두르는 동안 또렷하게 말하세요.' : v.best && v.best !== id ? `“${byId[v.best].kr}”로 들렸어요.` : '주문 발음을 알아듣지 못했어요.';
  S.res = { ...j, voice: v ? v.ok : null, said, why, ok };
  if (ok) {
    const n = S.step === 'trace' ? 1 : j.score >= 85 && v ? 3 : 2, was = S.stars[id] || 0; S.res.up = n > was;
    if (n > was) { S.stars[id] = n; store.set('stars', S.stars); }
    done(true, now, 600); cast(id);
  } else done(false, now, 1500);
}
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
    if (!(j.shape && j.dir)) { S.note = `“${byId[id].kr}”로 들렸지만 주문이 나가지 않았어요. ${j.why}`; return done(false, now, 1200); }
  } else {
    if (wait.idle && tip) { wait = null; mark = null; caster.rearm(tip, now); return; }
    if (near.d >= PASS) { S.note = '알아볼 수 있는 주문 동작이 아니에요.'; return done(false, now, 1200); }
    id = near.id;
  }
  const hit = m.ans.includes(id);
  S.note = hit ? '' : m.wrong[id] || `${byId[id].kr} 주문은 제대로 나갔지만 상황은 그대로입니다.`;
  if (hit) S.fixing = true;
  done(true, now, 600); cast(id, fromScene(m.g), hit);
}
function cast(id, g, hit) {
  const o = tip ? { x: tip.x * U, y: tip.y * U } : { x: W / 2, y: H * .8 };
  g ||= BEAM.includes(id) ? { x: o.x < W / 2 ? W * .7 : W * .3, y: H * .34 } : { x: W / 2, y: H / 2 };
  toast(byId[id].kr, byId[id].color); sound(id);
  fx.play(id, o, g, () => { if (hit) solve(); mark = null; }, hit);
}
function solve() {
  const m = mission(), n = Math.max(1, 3 - S.hint); S.fixing = false; S.fix = 1;
  S.solved[m.id] = Math.max(S.solved[m.id] || 0, n); store.set('solved', S.solved); draw();
}
let toastT = 0;
function toast(text, col) { const t = $('#toast'); t.textContent = text; t.style.color = col; t.hidden = false; toastT = performance.now() + 1900; }
function heard(t) { const h = $('#heard'); h.hidden = !t; h.textContent = t ? `들린 말: ${t}` : ''; }
voice.onheard = t => { heard(t); const mic = $('#mic'); if (mic) mic.textContent = `“${t}”`; if (wait) settle(performance.now()); };
voice.onfail = e => { S.voiceErr = e; draw(); };

/* ---------- 카메라와 입력 ---------- */
async function openCam(id) {
  S.err = ''; S.busy = '카메라를 켜는 중입니다.'; draw();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'Insecure' };
    closeCam();
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(id ? { deviceId: { exact: id } } : { facingMode: 'user' }), width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    cam.srcObject = s; await cam.play();
    s.getVideoTracks()[0].onended = () => { closeCam(); S.ready = false; S.err = '카메라 연결이 끊겼습니다. 다시 켜 주세요.'; sync(); draw(); };
    S.cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); S.camId = s.getVideoTracks()[0].getSettings().deviceId;
    navigator.wakeLock?.request('screen').catch(() => {});
    if (S.input === 'finger') { if (!finger) { S.busy = '손 인식 기능을 내려받는 중입니다.'; draw(); const f = new FingerTracker(); await f.load(); finger = f; } S.ready = true; }
    else if (color.color) S.ready = true; else { S.calib = true; S.picked = null; }
  } catch (e) {
    const cams = { NotAllowedError: '카메라 사용이 막혀 있습니다. 주소창의 카메라 표시를 눌러 허용해 주세요.', NotFoundError: '연결된 카메라를 찾지 못했습니다.', NotReadableError: '다른 프로그램이 카메라를 쓰고 있습니다. 그 프로그램을 닫고 다시 켜 주세요.', Insecure: '카메라는 https 주소나 localhost에서만 켤 수 있습니다.' };
    S.err = cams[e?.name] || (camOn() ? '손 인식 기능을 내려받지 못했습니다. 인터넷 연결을 확인하거나 스티커 방식을 쓰세요.' : '카메라를 켜지 못했습니다.'); S.ready = false;
  }
  S.busy = ''; clear(); sync(); draw();
}
function closeCam() { cam.srcObject?.getTracks().forEach(t => { t.onended = null; t.stop(); }); cam.srcObject = null; tip = null; tail = []; vt = -1; smooth.reset(); }
function sync() { if (!document.hidden && voiceOn() && S.ready && !S.calib && (acting() || S.view === 'setup' || fx.now)) voice.start(); else voice.stop(); }
document.addEventListener('visibilitychange', sync);

const spot = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
cv.addEventListener('pointerdown', e => {
  unlock(); const p = spot(e);
  if (S.calib && camOn()) { const v = toVideo(p.x, p.y); S.picked = color.pick(cam, v.x, v.y); draw(); return; }
  if (S.input !== 'touch' || !acting() || fx.now || wait) return;
  cv.setPointerCapture(e.pointerId); voice.mark(); heard(''); S.soft = ''; mark = null;
  tip = { x: p.x / U, y: p.y / U }; drawing = [{ ...tip, t: e.timeStamp }];
});
cv.addEventListener('pointermove', e => {
  if (!drawing) return;
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(q); tip = { x: p.x / U, y: p.y / U }; drawing.push({ ...tip, t: q.timeStamp }); }
});
const lift = () => { if (!drawing) return; const p = drawing; drawing = null; onEnd(p); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', () => { drawing = null; });

/* ---------- 무대 그리기 ---------- */
const line = (c, p, col, w) => { if (p.length < 2) return; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x, q.y)); c.stroke(); };
const px = p => p.map(q => ({ x: q.x * U, y: q.y * U }));
function trail(c, p, col = '217,247,255') { c.save(); c.globalCompositeOperation = 'lighter'; line(c, p, `rgba(${col},.22)`, U * .034); line(c, p, `rgba(${col},.5)`, U * .017); c.restore(); line(c, p, '#fff', U * .006); }
function startDot(c, p, r, pulse) { c.fillStyle = `rgba(255,115,82,${.2 + .14 * Math.sin(pulse * 4)})`; c.beginPath(); c.arc(p.x, p.y, r * 2.6, 0, 7); c.fill(); c.fillStyle = '#ff7352'; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); }
function guide(c, s, b, faint) {
  const p = s.pts.map(q => inBox(q, b)), k = b.s / 100; line(c, p, 'rgba(4,20,24,.5)', k * 6.4); line(c, p, `rgba(217,247,255,${faint ? .3 : .5})`, k * 3.4);
  const n = Math.max(2, Math.round(s.pts.length / 26)); c.fillStyle = '#eef6f5';
  for (let i = 1; i <= n; i++) { const j = Math.min(p.length - 2, Math.round(i / (n + .35) * p.length)), a = Math.atan2(p[j + 1].y - p[j - 1].y, p[j + 1].x - p[j - 1].x); c.save(); c.translate(p[j].x, p[j].y); c.rotate(a); c.beginPath(); c.moveTo(k * 4.2, 0); c.lineTo(-k * 3, -k * 3.6); c.lineTo(-k * 1.4, 0); c.lineTo(-k * 3, k * 3.6); c.closePath(); c.fill(); c.restore(); }
}
function wand(c, x, y, k) { c.save(); c.translate(x, y); c.rotate(.95); c.lineCap = 'round'; for (const [a, b, w, col] of [[0, 46, 2.2, '#8a5a34'], [20, 46, 3.2, '#6d4325'], [44, 62, 5, '#4d2d18']]) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.moveTo(a * k, 0); c.lineTo(b * k, 0); c.stroke(); } c.restore(); }
const demoLen = s => { let L = 0; for (let i = 1; i < s.pts.length; i++) L += Math.hypot(s.pts[i].x - s.pts[i - 1].x, s.pts[i].y - s.pts[i - 1].y); return clamp(L / 88, 1.3, 3.6); };
function demo(c, s, b, t) {
  const d = demoLen(s), q = (t % (d + 1.5)) - .5, f = clamp(q / d), z = f * f * (3 - 2 * f) * .5 + f * .5, p = s.pts.map(e => inBox(e, b)), n = z * (p.length - 1), i = Math.floor(n), e = p[Math.min(p.length - 1, i + 1)], a = { x: p[i].x + (e.x - p[i].x) * (n - i), y: p[i].y + (e.y - p[i].y) * (n - i) };
  guide(c, s, b, true); startDot(c, p[0], b.s * .028, t); trail(c, [...p.slice(0, i + 1), a]); wand(c, a.x, a.y, b.s / 100); glow(c, a.x, a.y, b.s * .09, '255,240,210', .9); return z;
}
function mirror(x, y, w, h) {
  const k = Math.max(w / cam.videoWidth, h / cam.videoHeight), vw = cam.videoWidth * k, vh = cam.videoHeight * k;
  cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); cx.translate(x + w / 2, y + h / 2); cx.scale(-1, 1); cx.drawImage(cam, -vw / 2, -vh / 2, vw, vh); cx.restore();
}
function track(now) {
  if (!camOn() || !cam.videoWidth || S.input === 'touch' || cam.currentTime === vt) return false;
  vt = cam.currentTime; const r = S.input === 'finger' ? finger?.update(cam, now) : color.color && color.update(cam);
  if (r) { if (now - seenAt > 400) smooth.reset(); tip = smooth.push(toStage(r)); seenAt = now; tail.push({ ...tip, t: now }); } else if (now - seenAt > 250) { tip = null; }
  tail = tail.filter(q => now - q.t < 260); return true;
}
function say(t) { const e = $('#status'); if (e.textContent !== t) e.textContent = t; }
function status() {
  if (S.busy) return S.busy; if (S.calib) return S.picked ? '동그라미가 스티커를 따라오는지 확인하세요' : '화면에서 지팡이 끝 스티커를 눌러 주세요';
  if (S.view === 'practice' && S.step === 'demo') return ''; if (fx.now || S.fix) return '';
  if (S.view === 'setup') return S.ready && camOn() ? (tip ? '지팡이 끝을 따라가고 있습니다' : '지팡이 끝이 보이지 않아요') : '';
  if (!acting()) return ''; if (wait) return wait.idle ? '' : '주문을 확인하고 있습니다';
  if (S.soft && caster.state !== 'cast') return S.soft;
  if (S.input === 'touch') return drawing ? '끝까지 그린 뒤 손을 떼세요' : S.view === 'mission' ? '화면에 주문 동작을 그리세요' : '주황 점에서 시작해 그리세요';
  if (caster.state === 'pause') return ''; if (!tip) return '지팡이 끝이 보이지 않아요';
  if (caster.state === 'cast') return '끝나면 그 자리에서 멈추세요'; if (caster.state === 'armed') return voiceOn() ? '지금 휘두르며 주문을 외치세요' : '지금 휘두르세요';
  return S.view === 'mission' ? '시작할 곳에서 지팡이를 잠깐 멈추세요' : '주황 점에 지팡이 끝을 대고 멈추세요';
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt;
  const fresh = track(now), act = acting() && !fx.now;
  if (act && !wait && fresh) caster.feed(tip, now);
  if (wait) settle(now);
  cx.clearRect(0, 0, W, H); const live = camOn() && cam.videoWidth > 0;
  if (S.view === 'mission') {
    if (S.fixing) S.vis = Math.min(1, (S.vis || 0) + (fx.now?.t > .7 ? dt / 2.4 : 0)); else S.vis = S.fix ? Math.min(1, (S.vis || 0) + dt / 1.5) : 0;
    const k = sceneK(); cx.save(); cx.translate(W / 2, H / 2); cx.scale(k, k); cx.translate(-500, -320); mission().draw(cx, clock, S.vis); cx.restore();
  } else if (live) { mirror(0, 0, W, H); if (!S.calib && S.view !== 'setup') { cx.fillStyle = 'rgba(5,24,28,.42)'; cx.fillRect(0, 0, W, H); } }
  else { const g = cx.createRadialGradient(W / 2, H * .5, U * .1, W / 2, H * .5, U * .95); g.addColorStop(0, '#1b4f59'); g.addColorStop(1, '#0a2429'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }

  const b = guideBox();
  if (!S.calib && !fx.now) {
    if ((S.view === 'practice' && S.step === 'demo') || S.view === 'book') chant(demo(cx, S.spell, b, clock));
    else if (S.view === 'practice' && S.ready) { if (S.step === 'trace') guide(cx, S.spell, b); if (S.input !== 'touch' || !drawing) startDot(cx, inBox(S.spell.pts[0], b), b.s * .034, clock); }
    if (S.view === 'mission' && S.hint >= 3 && !S.fix) { const s = U * .3, x = W - s - 14, y = 58; cx.fillStyle = 'rgba(4,18,22,.82)'; cx.beginPath(); cx.roundRect(x, y, s, s, 6); cx.fill(); demo(cx, byId[mission().ans[0]], { x: x + s * .16, y: y + s * .14, s: s * .68 }, clock); }
  }
  if (S.view === 'mission' && live) { const w = Math.min(W * .26, 210), h = w * cam.videoHeight / cam.videoWidth, y = H - h - 14; mirror(14, y, w, h); cx.strokeStyle = '#d9f7ff'; cx.lineWidth = 2; cx.strokeRect(14, y, w, h); }

  const show = S.ready || S.calib;
  if (show && !fx.now) {
    if (mark && (mark.ok === null || now < mark.until)) trail(cx, px(mark.pts), mark.ok === false ? '255,115,82' : mark.ok ? '143,240,196' : undefined); else if (drawing) trail(cx, px(drawing)); else if (caster.state === 'cast') trail(cx, px(caster.pts)); else if (S.input !== 'touch') line(cx, px(tail), 'rgba(217,247,255,.4)', U * .008);
  }
  fx.draw(cx, W, H, dt, tip && { x: tip.x * U, y: tip.y * U });
  if (tip && show && (S.input !== 'touch' || drawing)) {
    const x = tip.x * U, y = tip.y * U; if (!fx.now) glow(cx, x, y, U * .05, '255,244,214', .85);
    if (S.calib || S.view === 'setup') { cx.strokeStyle = '#ff7352'; cx.lineWidth = 4; cx.beginPath(); cx.arc(x, y, U * .045, 0, 7); cx.stroke(); }
    else if (act && caster.hold > .15 && caster.state !== 'cast' && !wait) { cx.strokeStyle = caster.state === 'armed' ? '#8ff0c4' : '#ff7352'; cx.lineWidth = 5; cx.beginPath(); cx.arc(x, y, U * .04, -1.57, -1.57 + 6.283 * caster.hold); cx.stroke(); }
  }
  if (toastT && now > toastT) { $('#toast').hidden = true; toastT = 0; }
  say(status());
}
function chant(z) { const n = panel.querySelectorAll('.kr.live span'); n.forEach((e, i) => e.classList.toggle('on', z > 0 && i < Math.ceil(z * n.length))); }

/* ---------- 옆 화면 ---------- */
const ICON = { ok: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5L7.2 14L15 4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', no: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>', wait: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9H14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' };
const btn = (act, text, o = {}) => `<button data-act="${act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${o.on !== undefined ? ` aria-pressed="${o.on}"` : ''}${o.off ? ' disabled' : ''}>${text}</button>`;
const stars = n => `<span class="stars" role="img" aria-label="별 ${n || 0}개">${'★'.repeat(n || 0)}<i>${'★'.repeat(3 - (n || 0))}</i></span>`;
const thumb = s => { const p = s.pts[0]; return `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${s.path}" fill="none" stroke="#d9f7ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${p.x}" cy="${p.y}" r="8" fill="#ff7352"/></svg>`; };
const list = act => Object.entries(LEVELS).map(([l, n]) => `<h3 class="dim">${l}단계 ${n}</h3><div class="list">${SPELLS.filter(s => s.level == l).map(s => btn(act, `${thumb(s)}${s.kr}${stars(S.stars[s.id])}`, { arg: s.id, on: s === S.spell })).join('')}</div>`).join('');
const err = () => S.err ? `<p class="warn" role="alert">${esc(S.err)}</p>` : '';

function inputCard() {
  if (S.calib) return `<div class="card"><h3>스티커 색 등록</h3><p>화면에 비친 스티커를 눌러 주세요. 평소 서서 연습할 자리에서 하면 더 잘 맞습니다.</p>${S.picked ? `<p><span class="swatch" style="background:hsl(${S.picked.h.toFixed()} ${(S.picked.s * 100).toFixed()}% ${(S.picked.v * (1 - S.picked.s / 2) * 100).toFixed()}%)"></span>${S.picked.warn ? `<span class="warn">${S.picked.warn}</span>` : '선명하게 잡혔습니다.'}</p><p class="dim">다른 곳에 동그라미가 뜨면 스티커를 다시 누르세요.</p>${btn('color', '이 색으로 정하기', { cls: 'go' })}` : ''}</div>`;
  return `<div class="card"><h3>먼저 준비가 필요해요</h3><p>지팡이 끝에 형광 초록이나 분홍 스티커를 감아 붙이고 카메라를 켜세요.</p>${err()}<div class="row">${btn('cam', S.busy ? '준비 중' : '카메라 켜기', { cls: 'go', off: !!S.busy })}${btn('touch', '화면에 직접 그리기')}</div><p class="dim">영상은 이 기기 안에서만 처리합니다. 주문 소리는 브라우저의 음성 인식 서비스로 보내질 수 있습니다.</p></div>`;
}
function checks() {
  const r = S.res, row = (v, t, d) => `<li class="${v === true ? 'ok' : v === false ? 'no' : 'wait'}">${ICON[v === true ? 'ok' : v === false ? 'no' : 'wait']}<b>${t}</b><span>${d}</span></li>`;
  return `<ul class="checks" aria-live="polite">${row(r?.shape, '모양', r ? (r.shape ? `정확도 ${r.score}점` : esc(r.why)) : '아직')}${row(r ? r.dir : null, '순서·방향', r ? (r.dir ? '맞았어요' : r.dir === false ? esc(r.why) : '모양이 맞으면 확인해요') : '아직')}${row(r ? r.voice : null, '주문', !voiceOn() ? '확인하지 않음' : r ? (r.voice ? '맞았어요' : r.shape && r.dir ? esc(r.why) + (r.said ? ` 들린 말: “${esc(r.said)}”` : '') : r.said ? `들린 말: “${esc(r.said)}”` : '들리지 않았어요') : '아직')}</ul>`;
}
const VIEW = {
  practice() {
    const s = S.spell, i = SPELLS.indexOf(s), r = S.res, demoing = S.step === 'demo';
    return `<div><h2>${s.name}</h2><p class="kr${demoing ? ' live' : ''}" aria-label="${s.kr}">${[...s.kr].map(c => c === ' ' ? ' ' : `<span class="on">${c}</span>`).join('')}</p><p>${s.effect}. ${stars(S.stars[s.id])}</p></div>
<div class="seg">${[['demo', '시범'], ['trace', '따라 그리기'], ['solo', '혼자 하기']].map(([k, t]) => btn('step', t, { arg: k, on: S.step === k })).join('')}</div>
${demoing ? `<ol>${s.steps.map(t => `<li>${t}</li>`).join('')}</ol>${btn('step', '따라 그리기', { arg: 'trace', cls: 'go' })}` : !S.ready ? inputCard() : `${checks()}${r?.ok ? `<p class="big">${r.up ? '새 별을 얻었습니다. ' : '주문이 발동했습니다. '}${S.step === 'trace' ? '이제 안내선 없이 해 보세요.' : (S.stars[s.id] || 0) < 3 ? '85점을 넘기고 주문까지 맞히면 별 3개입니다.' : '완벽합니다.'}</p><div class="row">${S.step === 'trace' ? btn('step', '혼자 하기', { arg: 'solo', cls: 'go' }) : btn('spell', '다음 주문', { arg: SPELLS[(i + 1) % 16].id, cls: 'go' })}</div>` : ''}${r && r.shape && r.dir && r.voice === false && r.said ? btn('learn', `“${esc(r.said)}”도 맞는 발음으로 기억하기`) : ''}`}
<div class="row">${'speechSynthesis' in window ? btn('speak', '발음 듣기') : ''}${S.stars[s.id] ? btn('show', '효과 다시 보기') : ''}</div>
${S.voiceErr && !demoing ? `<p class="warn">${S.voiceErr} 지금은 동작만 확인합니다.</p>` : ''}${list('spell')}<p class="dim">동작 출처: ${s.src}</p>`;
  },
  mission() {
    const m = mission(), a = byId[m.ans[0]], alt = m.ans[1] && byId[m.ans[1]];
    return `<div><p class="dim">미션 ${S.m + 1} / ${MISSIONS.length}</p><h2>${m.title}</h2></div><p class="big">${m.ask}</p>
${S.fix ? `<div class="card" role="status"><h3>해결했습니다</h3><p>${m.done}</p><p>${stars(S.solved[m.id])} 정답: ${a.kr}${alt ? ` 또는 ${alt.kr}` : ''}</p></div><div class="row">${btn('m', S.m + 1 < MISSIONS.length ? '다음 미션' : '처음 미션으로', { arg: (S.m + 1) % MISSIONS.length, cls: 'go' })}${btn('m', '다시 하기', { arg: S.m })}</div>`
    : `${S.ready ? '<p class="dim">알맞은 주문을 떠올려 동작과 함께 시전하세요.</p>' : inputCard()}${S.note ? `<p class="hint" role="status">${esc(S.note)}</p>` : ''}${S.hint ? `<div class="card"><p>${m.hint}</p>${S.hint > 1 ? `<p class="kr">${a.kr}</p><p class="dim">${a.effect}.</p>` : ''}${S.hint > 2 ? `<ol>${a.steps.map(t => `<li>${t}</li>`).join('')}</ol>` : ''}</div>` : ''}${S.hint < 3 ? btn('hint', ['힌트 보기', '주문 이름 보기', '동작 보기'][S.hint]) : ''}`}
<div class="list">${MISSIONS.map((q, i) => btn('m', `${i + 1}${stars(S.solved[q.id])}`, { arg: i, on: i === S.m })).join('')}</div>`;
  },
  book() {
    const n = SPELLS.reduce((k, s) => k + (S.stars[s.id] || 0), 0), s = S.spell;
    return `<div><h2>주문책</h2><p>모은 별 ${n} / 48, 해결한 미션 ${Object.keys(S.solved).length} / ${MISSIONS.length}</p></div>
<div class="card"><h3>${s.name}</h3><p class="kr live" aria-label="${s.kr}">${[...s.kr].map(c => c === ' ' ? ' ' : `<span>${c}</span>`).join('')}</p><p>${s.effect}.</p><ol>${s.steps.map(t => `<li>${t}</li>`).join('')}</ol><div class="row">${btn('train', '연습하기', { cls: 'go' })}${'speechSynthesis' in window ? btn('speak', '발음 듣기') : ''}</div></div>${list('look')}`;
  },
  setup() {
    return `<h2>설정</h2><div class="card"><h3>지팡이 따라가기</h3><div class="seg">${[['sticker', '스티커'], ['finger', '검지 끝'], ['touch', '화면에 그리기']].map(([k, t]) => btn('input', t, { arg: k, on: S.input === k, off: !!S.busy })).join('')}</div><p>${{ sticker: '지팡이 끝에 감은 스티커의 색을 따라갑니다. 배경과 옷에 없는 선명한 색이 좋습니다.', finger: '지팡이 없이 검지 끝을 따라갑니다. 처음 한 번 인식 기능을 내려받습니다.', touch: '마우스나 손가락으로 화면에 그립니다. 카메라는 쓰지 않습니다.' }[S.input]}</p>${err()}
${S.input === 'touch' ? '' : `<div class="row">${camOn() ? btn('camoff', '카메라 끄기') : btn('cam', S.busy ? '준비 중' : '카메라 켜기', { cls: 'go', off: !!S.busy })}${camOn() && S.input === 'sticker' && !S.calib ? btn('recal', '스티커 색 다시 등록') : ''}</div>${S.cams?.length > 1 && camOn() ? `<label>카메라 <select data-sel="cam">${S.cams.map((c, i) => `<option value="${esc(c.deviceId)}"${c.deviceId === S.camId ? ' selected' : ''}>${esc(c.label || `카메라 ${i + 1}`)}</option>`).join('')}</select></label>` : ''}`}</div>${S.calib ? inputCard() : ''}
<div class="card"><h3>주문 듣기</h3>${Voice.supported ? `<label><input type="checkbox" data-chk="voice"${S.voice ? ' checked' : ''}>주문 발음도 확인하기</label>${S.voiceErr ? `<p class="warn">${S.voiceErr}</p>` : S.voice ? `<p>${S.ready ? '주문을 말해 보세요. <b id="mic">아직 들린 말이 없습니다.</b>' : '입력 준비가 끝나면 여기서 마이크를 시험할 수 있습니다.'}</p>` : ''}<p class="dim">소리는 브라우저의 음성 인식 서비스로 보내질 수 있습니다. 영상은 이 기기 안에서만 처리합니다.</p>` : '<p class="warn">이 브라우저는 음성 인식을 지원하지 않아 동작만 확인합니다. 크롬이나 엣지를 쓰면 주문도 확인할 수 있습니다.</p>'}<label><input type="checkbox" data-chk="sound"${S.sound ? ' checked' : ''}>효과음 켜기</label></div>
<div class="card"><h3>기록</h3><p>별과 미션 기록은 이 브라우저에만 저장됩니다.</p>${btn('wipe', S.sure ? '정말 지우기' : '기록 지우기')}</div>`;
  },
};
let shown = '';
function draw() {
  const f = document.activeElement, key = panel.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"]${f.dataset.arg !== undefined ? `[data-arg="${f.dataset.arg}"]` : ''}` : '';
  const h = VIEW[S.view](), page = S.view + S.spell.id + S.m; panel.innerHTML = h; if (page !== shown) { shown = page; panel.scrollTop = 0; }
  if (key) panel.querySelector(key)?.focus({ preventScroll: true });
  document.body.dataset.view = S.view;
  document.querySelectorAll('nav button').forEach(b => b.dataset.view === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
function go() { fx.stop(); $('#toast').hidden = true; S.fixing = false; clear(); sync(); draw(); }
function setMission(i) { S.m = i; S.hint = 0; S.fix = 0; S.vis = 0; S.note = ''; go(); }
const ACT = {
  step(k) { S.step = k; clock = 0; go(); },
  spell(id) { S.spell = byId[id]; store.set('spell', id); S.step = 'demo'; clock = 0; go(); if (innerWidth <= 820) scrollTo({ top: 0, behavior: 'smooth' }); },
  look(id) { S.spell = byId[id]; clock = 0; draw(); }, train() { S.view = 'practice'; ACT.spell(S.spell.id); },
  cam() { if (S.input === 'touch') { S.input = 'sticker'; store.set('input', S.input); } openCam(); },
  camoff() { closeCam(); S.ready = S.calib = false; go(); },
  touch() { ACT.input('touch'); },
  input(k) { if (k === S.input && S.ready) return; const on = camOn(); S.input = k; S.err = ''; store.set('input', k); S.calib = false; if (k === 'touch') { closeCam(); S.ready = true; go(); } else { S.ready = false; if (on) openCam(); else go(); } },
  recal() { S.calib = true; S.picked = null; S.ready = false; go(); },
  color() { store.set('color', color.color); S.calib = false; S.ready = true; go(); },
  learn() { learn(S.res.said, S.spell.id); S.res = null; draw(); },
  show() { clear(); tip = S.input === 'touch' ? null : tip; cast(S.spell.id); },
  speak() { const u = new SpeechSynthesisUtterance(S.spell.kr); u.lang = 'ko-KR'; u.rate = .85; voice.stop(); u.onend = u.onerror = () => { voice.reset(); sync(); }; speechSynthesis.cancel(); speechSynthesis.speak(u); },
  hint() { S.hint++; clock = 0; draw(); }, m(i) { setMission(+i); },
  wipe() { if (!S.sure) { S.sure = true; draw(); return; } S.sure = false; S.stars = {}; S.solved = {}; store.set('stars', {}); store.set('solved', {}); draw(); },
};
panel.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; unlock(); if (b.dataset.act !== 'wipe') S.sure = false; ACT[b.dataset.act](b.dataset.arg); });
panel.addEventListener('change', e => {
  const t = e.target; if (t.dataset.sel === 'cam') openCam(t.value);
  if (t.dataset.chk === 'voice') { S.voice = t.checked; S.voiceErr = ''; store.set('voice', S.voice); sync(); draw(); }
  if (t.dataset.chk === 'sound') { S.sound = t.checked; setSound(S.sound); store.set('sound', S.sound); }
});
$('nav').addEventListener('click', e => { const v = e.target.dataset.view; if (!v || v === S.view) return; unlock(); S.view = v; S.sure = false; clock = 0; if (v === 'mission') setMission(S.m); else { if (v === 'practice' && !S.ready) S.step = 'demo'; go(); } });

if (S.input === 'touch') S.ready = true;
new ResizeObserver(size).observe(cv); size(); draw(); requestAnimationFrame(frame);
