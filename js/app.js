import { SPELLS, PLAY, byId, ofYear } from './spells.js';
import { judge, classify, twins, PASS } from './judge.js';
import { Voice, matchVoice, holds, learn } from './voice.js';
import { ColorTracker, FingerTracker, Smooth } from './tracker.js';
import { Caster } from './caster.js';
import { Effects, glow, clamp, io } from './effects.js';
import * as A from './audio.js';
import * as R from './record.js';
import { MISSIONS } from './missions.js';
import { SCENE } from './scenes.js';
import { my, setWand, get, PARTS, PRESETS, opened as owns, lack, price, unlock, settle as rewand, forget } from './wand.js';
import { put, earn, pay, coins, RATE } from './purse.js';
import { item, buy, setOwn, front, pics, touched, gallery, owned } from './museum.js';
import { TRAIL, SHAPE, MOTE } from './trails.js';
import { store, stale } from './store.js';
import { S, NEED, inp, ready, voiceOn, mission, playing, acting, has, can, left, full, year, todo, answers, open, nextMission, quest, task, fits, free, banned, waiting, untried, PASS_AT } from './state.js';
import * as LAB from './lab.js';
import { draw as deal, clash, ROUND, SOUNDS, PAY, BONUS } from './bank.js';
import { deal as paper } from './exam.js';
import { came, draw, drawMute, FIRST, hold, justTurned, lit, narrow, page, recErr, sift, TAB, toTop, unfold } from './ui.js';
import { left as undoneAt, PAGE } from './quizui.js';
import { recNow, takes } from './modals.js';
import { t as text, lang, setLang, chosen, art } from './lang.js';
import { download, read } from './saves.js';
import { reveal, skip, showing } from './reveal.js';
import { visit } from './visits.js';

const $ = q => document.querySelector(q), Q = new URLSearchParams(location.search);
const cv = $('#stage'), cx = cv.getContext('2d'), cam = $('#cam'), panel = $('#panel'), dlg = $('#modal'), veil = $('#veil');
const CAREFUL = !Q.has('test') || Q.has('tap');          // 막 누르는 것을 가려내는지. 시험할 때는 기다리지 않도록 끈다
const BEAM = ['stupefy', 'expelliarmus', 'incendio', 'aguamenti'];
// 거의 곧은 동작인지. 카메라에서는 지팡이를 옮기기만 해도 이런 모양이 나오므로 조심해서 받아들인다
const straight = id => { const p = byId[id].pts; let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return Math.hypot(p[p.length - 1].x - p[0].x, p[p.length - 1].y - p[0].y) > L * .93; };
const LAND = { aguamenti: .5, incendio: .5, lumos: .4, wingardium: .6, alohomora: .8, reparo: .5, riddikulus: .45, revelio: .5, silencio: .5, patronum: 1.2, ventus: .6, scourgify: .7, accio: .5, reducio: .6, engorgio: .6, avis: .9, herbivicus: .7, flipendo: .3, descendo: .6, tarantallegra: .5, reducto: .42, pointme: 1.2, ascendio: .4, bombarda: .5, ebublio: .5, furnunculus: .4, metelojinx: 1.1, meteolojinx: .9, tergeo: .5, cistem: .8, reparifarge: 1.2, titillando: .45, mimblewimble: .5, locomotorwibbly: .45, salviohexia: .7, specialis: .9, muffliato: .6, vermillious: .7, cantis: .5, lacarnum: .5, flagrante: .8, glacius: .5, fumos: .4, nebulus: .6, flipendomaxima: .42, confringo: .62, waddiwasi: .48, caveinimicum: .7, araniaexumai: 1.12, episkey: .9, vulnera: 1.2, ferula: .6, skurge: .7, depulso: .42, mobiliarbus: .6, mobilicorpus: .75, colloportus: .9, homenum: .5, aparecium: .7, apparevestigium: .4, serpensortia: .45, orchideous: .5, avifors: 1.1, felifors: 1, strigiforma: 1, veraverto: 1.4, diminuendo: .5, inflatus: .5, colovaria: .7, duro: .55, spongify: .5, evanesco: .6, deletrius: .9, defodio: .45, deprimo: 1, diffindo: .35, impervius: 1, pack: .5,
  petrificus: .42, immobulus: .85, impedimenta: .8, incarcerous: .42, brachiabindo: .42, fulgari: .45, locomotormortis: .42, colloshoo: .45, levicorpus: .48, obscuro: .9, obliviate: .6, confundo: .45, somnium: .9, legilimens: .8, rictusempra: .4, densaugeo: .6, slugulus: .42, mucus: .6, melofors: .85, anteoculatia: .6, langlock: 1.15, entomorphis: .95, nox: .3, surgito: .9, relashio: .78, vipera: 1.1 };   // 주문이 장면에 닿기까지 걸리는 시간(초)
const VOICE_WAIT = 2800, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

let W = 1, H = 1, U = 1, last = 0, clock = 0, stage = null, veiled = 1, loadDim = 1, power = .5;
const fx = new Effects(), voice = new Voice(), smooth = new Smooth(), color = new ColorTracker(store.get('color', null));
let auto = null, pend = null, hover = null, pose = null, finger = null, tip = null, seenAt = 0, tail = [], wait = null, mark = null, drawing = null, vt = -1, chant = null, flash = null, gateAt = null, motes = [], prev = null, swung = false, away = 0, spill = [];
const caster = new Caster({ armed() { voice.mark(); A.sfx('armed', { vol: .8 }); heard(''); S.soft = ''; }, start() { mark = null; A.sfx('swing', { vol: .5 }); }, end: onEnd });
const camOn = () => !!cam.srcObject, busy = () => !!(fx.now || pend || auto), ray = () => my.glow === 'rainbow' ? [0, .333, .667].map(k => Math.round(168 + 87 * Math.cos(6.283 * (clock * .2 - k)))).join() : get(my, 'glow')[0];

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
const goal = id => { const [u, v] = mission().g; return !stage?.now ? { x: W * u, y: H * (1 - v) } : SCENE[mission().id].goal?.(stage, id, S.mem) || stage.pic(u, v); };
function setGate() {
  if (S.view === 'practice') { const p = inBox(S.spell.pts[0], guideBox()); caster.gate = { x: p.x / U, y: p.y / U, r: S.step === 'solo' ? .11 : .08 }; } else caster.gate = null;
}

/* ---------- 장소: 방, 음악, 둘레의 소리 ---------- */
const ROOM = { intro: 'gate', lab: 'lab', labs: 'lab', home: 'great', quiz: 'great', exam: 'great', quests: 'great' };
const roomOf = () => S.view === 'museum' ? (S.mu.on === 'room' ? item(S.mu.id).room : 'museum') : S.view === 'mission' ? (playing() ? SCENE[mission().id].room : 'great') : ROOM[S.view] || 'hall';
const needs = SC => { for (const n of [...SC.pics || [], ...Object.entries(SC.more || {}).flatMap(([id, l]) => has(id) ? l : [])]) stage.sprite(n).catch?.(() => {}); };          // 장면이 바뀌는 순간에 끊기지 않도록 그림을 미리 받는다
let again = 0;
function enterRoom() {
  const r = roomOf(); clearTimeout(again); if (stage && (stage.want !== r || stage.now?.name !== r)) stage.enter(r).catch(e => { console.warn(r, e); if (roomOf() !== r) return; tell(text.live.noRoom); clearTimeout(again); again = setTimeout(enterRoom, 5000); });          // 받지 못하면 알리고, 같은 곳에 있는 동안 다시 받아 본다
}
function place() {
  enterRoom();
  if (S.view === 'intro') return; const M = playing() && SCENE[mission().id];
  if (M && stage) needs(M);
  if (S.view === 'museum' && stage) for (const n of pics(S.mu)) stage.sprite(n).catch?.(() => {});
  A.music(S.view === 'home' ? 'theme' : M || S.view === 'exam' ? 'quest' : 'study'); A.ambience(M ? M.amb || 'amb_hall' : 'amb_hall', M?.amb ? .55 : .35);
  const nx = M ? nextMission() : -1; if (nx >= 0 && stage) setTimeout(() => { const n = SCENE[MISSIONS[nx].id]; stage.clip(n.room).then(() => needs(n)).catch(() => {}); }, 2500);
}

/* ---------- 시전과 판정 ---------- */
// 다음에 누를 단추로 옮겨 간다. 종이 아래에 가려 있으면 보이는 데까지 올린다
function reach(q) { const b = panel.querySelector(q); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: narrow() ? 'end' : 'nearest', behavior: calm ? 'auto' : 'smooth' }); }
function clear() { auto = pend = wait = mark = drawing = chant = null; S.res = null; S.soft = ''; caster.reset(); voice.reset(); setGate(); heard(''); }
function onEnd(pts) {
  const now = performance.now(); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (L < .25 || pts.length < 6) { S.soft = inp() === 'touch' ? text.live.bigDraw : text.live.bigSwing; caster.pause(now, 300); return; }
  if (S.view === 'wand') return flourish(pts, now);
  let good, near = null, idle = false;
  if (S.view === 'practice') { const j = judge(pts, S.spell.id); good = j.shape && j.dir; }
  else { near = aimAt(pts); good = !!near.id; idle = inp() !== 'touch' && (!good || (straight(near.id) && !fits(quest(), near.id))); }
  wait = { pts, near, idle, until: now + (!voiceOn() ? 0 : idle ? 500 : good ? VOICE_WAIT : 900) }; mark = { pts, ok: null };
  settle(now);
}
// 지팡이 화면에서 자유롭게 휘두르기: 획득한 주문의 모양이면 그 주문이 나가고, 아니면 빛 가루만 흩어진다
function flourish(pts, now) {
  const L = classify(pts).filter(q => q.d < PASS), id = L.find(q => has(q.id))?.id; caster.pause(now, 700); mark = { pts, ok: id ? true : undefined, until: now + 1100 };
  for (let i = 0; i < 46; i++) { const q = pts[Math.floor(Math.random() * pts.length)], a = Math.random() * 6.283, v = U * (.03 + .13 * Math.random()); motes.push({ x: q.x * U, y: q.y * U, vx: Math.cos(a) * v, vy: Math.sin(a) * v - U * .03, a: 0, l: .7 + Math.random() * .9, r: (.003 + Math.random() * .006) * U, s: a }); }
  if (id) return cast(id); A.sfx('armed', { vol: .45 }); if (L.length) S.soft = text.wand.none;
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
  if (move && v && !v.ok) why = !said ? text.live.noVoice : v.best && v.best !== id ? text.live.heardAs(byId[v.best].title) : text.live.unclear;
  S.res = { ...j, voice: v ? v.ok : null, said, why, ok };
  if (ok) { S.res.up = award(id, S.step === 'trace' ? 1 : j.score >= 85 && v ? 3 : 2); if (S.step === 'solo') gain(id); done(true, now, 600); cast(id); reach('.big + .row .go'); } else done(false, now, 1500);
}
function award(id, n) { if (n <= (S.stars[id] || 0)) return false; S.stars[id] = n; store.set('stars', S.stars); A.sfx('star', { wait: 1.6, vol: .7 }); return true; }
// 주문을 획득한다. 안내선 없이 혼자 성공하거나(중급·고급), 초급에서 문제를 세 번 맞히면 불린다
function gain(id) {
  if (has(id)) return; const s = byId[id]; S.got[id] = 1; store.set('got', S.got);
  S.news = { id, y: s.year && full(s.year) ? s.year : 0, on: false }; if (!open(mission())) S.m = Math.max(0, nextMission(-1));
}
// 획득한 주문의 카드가 주문책에 꽂히는 장면. 효과가 끝난 뒤에 나온다
function celebrate() {
  if (showing()) { skip(); return true; } const n = S.news; if (!n || n.on) return false; const s = byId[n.id], from = pose ? { x: pose.x * U / W, y: pose.y * U / H } : { x: .5, y: .6 };
  fx.stop(); auto = pend = null; $('#toast').hidden = true; A.sfx('card', { vol: .9 }); hold();
  reveal(s, from, () => { if (S.news !== n) return; n.on = true; draw(); reach('.won + .row .go'); if (n.y) { A.sfx('solve', { vol: .8 }); toast(text.school.done(n.y), '#ffd98a'); } sync(); });
  return true;
}
// 미션이나 시험에서 그린 동작이 어떤 주문인지: 이 상황에 맞는 주문으로도 볼 수 있으면 그 주문으로 받아 준다. 닮은 동작이 많기 때문이다
// 그다음은 획득한 주문 가운데 가장 가까운 것. 아직 모르는 주문이면 lack에 담는다
function aimAt(pts) {
  const fit = a => { const j = judge(pts, a); return j.shape && j.dir; }, id = answers(quest()).find(fit); if (id) return { id };
  const L = classify(pts).filter(q => q.d < PASS), mine = L.find(q => !barred(q.id)); return mine ? { id: mine.id } : { id: null, lack: L[0]?.id };
}
// 지금 쓸 수 없는 주문이면 그 까닭을 돌려준다
const barred = id => { const s = byId[id]; return banned(s) ? text.mission.dark(s.title) : !has(id) ? text.mission.unlearned(s.title) : task() && free(s) ? text.exam.only(s.title) : ''; };
function settleMission(now, end) {
  const m = quest(), said = voice.texts, near = wait.near; let id;
  if (voiceOn()) {
    id = answers(m).find(a => matchVoice(said, a).ok); const other = id ? null : matchVoice(said, m.ans[0]).best;
    if (other && (end || !answers(m).some(a => holds(a, other)))) id = other;          // 정답의 앞부분만 받아 적힌 것일 수 있으면 끝까지 기다린다
    if (!id) {
      if (!end) return;
      if (wait.idle && !said.length && tip) { wait = null; mark = null; voice.mark(); caster.rearm(tip, now); return; }
      S.note = said.length ? text.live.unclear2 : text.live.noVoice2; return done(false, now, 1200);
    }
    if (barred(id)) { S.note = barred(id); return done(false, now, 1200); }
    const j = judge(wait.pts, id);
    if (!(j.shape && j.dir)) { S.note = text.live.heardNo(byId[id].title, j.why); return done(false, now, 1200); }
  } else {
    if (wait.idle && tip) { wait = null; mark = null; caster.rearm(tip, now); return; }
    if (!near.id) { S.note = near.lack ? barred(near.lack) : text.mission.unknown; return done(false, now, 1200); }
    id = near.id;
  }
  if (task()) { done(true, now, 600); examMark(id); cast(id); return; }
  const hit = fits(m, id);
  S.note = hit ? '' : off(m, id);
  if (hit) credit();
  done(true, now, 600); cast(id, true, hit);
}
const off = (m, id) => text.missions[m.id].wrong[id] || text.mission.same(byId[id].title);          // 맞지 않는 주문을 썼을 때 벌어지는 일
/* ---------- 발동: 목소리가 먼저 나가고, 외침이 절정에 이를 때 효과가 터진다 ---------- */
const speaks = () => A.mix.cast && (S.mode !== 'adv' || S.view === 'quiz' || A.mix.castAdv);
const utter = (id, o = {}) => { voice.stop(); return A.say(id, { ...o, ...(byId[id].year !== null ? {} : { who: 'w' }), start() { voice.stop(); }, done() { voice.reset(); sync(); } }); };      // 주문책에만 있는 주문은 여자 목소리뿐이다
function cast(id, aimed, hit, quiet) {
  const p = pend = { id, aimed, hit, at: performance.now() + (quiet || !speaks() ? 0 : 1100) };
  if (p.at > performance.now() + 1) utter(id).then(d => { if (pend === p) p.at = performance.now() + Math.min(750, d * 550); });
}
function fire() {
  const { id, aimed, hit } = pend, o = pose ? { x: pose.x * U, y: pose.y * U } : { x: W / 2, y: H * .8 }, g = aimed ? goal(id) : target(id, o); pend = null;
  const s = byId[id], col = SPARK[s.cat], own = fx.has(id); toast(s.title, s.color || `rgb(${col})`); if (own) A.sfx(id); if (hit) { S.mem.id = SCENE[mission().id].as?.[id] || id; S.mem.spell = id; S.mem.at = LAND[id] ?? .7; }
  fx.play(own ? id : 'spark', o, own ? g : { x: W / 2, y: H * .42 }, () => { if (hit) solve(); mark = null; if (S.view === 'practice') celebrate(); sync(); }, hit, col, aimed);
}
const SPARK = { light: '255,236,170', elem: '255,150,70', fight: '255,96,72', guard: '120,190,255', dark: '110,255,140', heal: '150,255,205', move: '255,220,140', find: '160,225,255', change: '232,160,255', thing: '255,204,128', bind: '196,204,255', mind: '190,150,255', prank: '255,160,212', undo: '226,238,255' };
const target = (id, o) => fx.to(id, W, H) || (BEAM.includes(id) ? { x: o.x < W / 2 ? W * .7 : W * .3, y: H * .34 } : { x: W / 2, y: H / 2 });
// 맞는 주문이 나간 순간에 바로 적어 둔다. 장면이 끝나기 전에 다른 화면으로 가도 푼 것으로 남는다
function credit() { const id = mission().id, n = Math.max(1, { beg: 1, mid: 2, cam: 2, adv: 3 }[S.mode] - S.hint); S.fixing = true; S.solved[id] = Math.max(S.solved[id] || 0, n); store.set('solved', S.solved); }
function solve() { S.fixing = false; S.fix = 1; A.sfx('solve', { vol: .8 }); draw(); reach('.done + .row .go'); }
/* ---------- 초급: 보기에서 고르기 ---------- */
// 고른 주문의 동작을 화면 속 손이 대신 그린 뒤 발동한다. 목소리는 동작과 함께 시작한다
function perform(id, then) { fx.stop(); $('#toast').hidden = true; mark = null; auto = { s: byId[id], t: 0, d: demoLen(byId[id]) * .5, then }; A.sfx('swing', { vol: .5 }); if (speaks()) utter(id); }
// 한 학년의 주문을 섞어서 묻는다. 같은 주문은 물을 때마다 묻는 방식이 달라지므로(동작, 효과, 설명) 세 번 맞히면 셋을 다 아는 셈이다
const KINDS = ['move', 'fx', 'what'];
function newQuiz() {
  const lab = free(S.spell), y = lab ? null : left(S.spell.year).length || S.spell.year === 0 ? S.spell.year : year(), was = S.q?.id, all = lab ? LAB.mine() : y || S.spell.year === 0 ? ofYear(y) : SPELLS, need = all.filter(s => !has(s.id)), L = need.filter(s => s.id !== was);
  if (lab && need.length && has(S.spell.id)) { S.spell = need[0]; store.set('spell', S.spell.id); }          // 연구실 주문은 하나를 획득할 때까지 그 주문만 묻고, 다음 주문으로 넘어간다
  const a = lab || (!S.q && need.includes(S.spell)) ? S.spell : pick(L.length ? L : all.filter(s => s.id !== was)), n = S.know[a.id] || 0, type = has(a.id) ? pick(KINDS) : KINDS[n % 3];      // 하나만 남았으면 배운 주문과 번갈아 묻는다
  const ok = s => s !== a && (type === 'move' ? !twins(s.id, a.id) : !clash(a, s)), near = shuffle(all.filter(ok)), far = shuffle(SPELLS.filter(s => ok(s) && !all.includes(s) && s.year)), bad = near.slice(0, far.length ? 2 : 3); while (bad.length < 3 && far.length) bad.push(far.pop());
  S.news = null; S.q = { id: a.id, type, y, opts: shuffle([a, ...bad]).map(s => s.id), out: [], ok: false, note: '' }; clock = 0; warm(a.id);
  if (type === 'fx') replay();
}
function replay() { const id = S.q.id, o = pose ? { x: pose.x * U, y: pose.y * U } : { x: W * .55, y: H * .6 }; fx.stop(); const own = fx.has(id); if (own) A.sfx(id); fx.play(own ? id : 'spark', o, target(id, o), () => { mark = null; }, false, SPARK[byId[id].cat]); }
function answer(id) {
  const q = S.q; if (auto || pend || q.ok) return;
  if (id !== q.id) { q.out.push(id); q.note = text.practice.nope(byId[id].title, byId[id].effect); A.sfx('miss', { vol: .7 }); draw(); return; }
  q.ok = true; q.note = ''; if (!q.out.length && !has(id)) { const n = S.know[id] = (S.know[id] || 0) + 1; store.set('know', S.know); if (n >= NEED) { gain(id); award(id, 1); } } draw(); reach('[data-act=next]'); perform(id, () => cast(id, false, false, true));
}
// 보기는 획득한 주문으로만 낸다. 예전 기록 때문에 획득한 주문이 모자라면 아직 모르는 주문도 섞는다
function setOpts() {
  const m = mission(), a = pick(answers(m)), W = text.missions[m.id].wrong, all = [...m.ans, ...m.lab || []].map(id => byId[id]), ok = s => !banned(s) && !fits(m, s.id) && !(m.no || []).includes(s.id) && !(free(s) && all.some(x => clash(x, s))), mine = shuffle(PLAY.filter(s => ok(s) && has(s.id)));
  S.opts = shuffle([a, ...[...mine.filter(s => W[s.id]), ...mine.filter(s => !W[s.id]), ...shuffle(SPELLS.filter(s => ok(s) && !has(s.id)))].slice(0, 3).map(s => s.id)]); S.out = [];
}
function choose(id) {
  if (busy() || S.fixing || S.fix) return; const m = mission(), hit = fits(m, id); S.note = ''; if (!has(id)) { S.out.push(id); S.note = barred(id); A.sfx('miss', { vol: .7 }); draw(); return; }
  if (hit) credit(); else S.out.push(id); draw(); perform(id, () => { if (!hit) { S.note = off(m, id); draw(); } cast(id, true, hit, true); });
}
// 고른 궤적을 바로 보여 준다: 손이 물결을 하나 긋는다
const WAVE = { pts: Array.from({ length: 60 }, (_, i) => { const t = i / 59; return { x: 6 + 88 * t, y: 52 - 34 * Math.sin(t * 6.283) }; }) };
function wave() { if (busy()) return; still(); auto = { s: WAVE, t: 0, d: 1.35, then() { mark = { pts: WAVE.pts.map(q => { const p = inBox(q, guideBox()); return { x: p.x / U, y: p.y / U }; }), until: performance.now() + 900 }; } }; A.sfx('swing', { vol: .5 }); }
/* ---------- 학년 시험 ---------- */
function examStart() { S.x = { ...S.x, on: 'play', list: paper(S.x.y), i: 0, won: false }; examShow(); }
function examShow() { S.note = ''; go(); for (const q of S.x.list.slice(S.x.i, S.x.i + 2)) warm(q.id); }
// 한 문제에 답은 한 번뿐이다. 알아볼 수 없는 동작은 여기까지 오지 않는다. 점수는 마지막 문제에 답한 순간에 바로 적어 둔다. 결과를 보지 않고 나가도 합격이 남는다
const score = X => X.list.filter(q => q.ok).length;
function examMark(id) { const X = S.x, q = task(); q.pick = id; q.ok = q.ans.includes(id); S.note = ''; if (X.list.every(x => x.pick !== null)) { S.pass[X.y] = Math.max(S.pass[X.y] || 0, score(X)); store.set('exam', S.pass); } A.sfx(q.ok ? 'star' : 'miss', { vol: .75 }); draw(); reach('[data-act=xnext]'); }
function examPick(id) { if (busy() || task()?.pick !== null) return; examMark(id); perform(id, () => cast(id, false, false, true)); }
function examNext() {
  const X = S.x; if (!task() || task().pick === null) return; if (X.i + 1 < X.list.length) { X.i++; return examShow(); }
  X.on = 'end'; X.won = score(X) >= PASS_AT; X.t = 0; go(); A.sfx(X.won ? 'medal' : 'page', { vol: .9 });
}
// 합격하면 메달이 위에서 내려와 흔들리다 멈춘다
function medal(o, dt) {
  const X = S.x, t = X.t += dt, f = calm ? 1 : clamp(t / .9), z = 1 - (1 - f) ** 3, h = Math.min(H * .74, W * .92), sw = calm ? 0 : Math.exp(-Math.max(0, t - .7) * .55) * Math.sin((t - .7) * 3.1) * .16 * f + Math.sin(t * 1.1) * .010;
  o.lights.push({ x: W * .30, y: H * .30, z: 1.5, col: '255,214,150', pow: 1.1 * f }); o.sprites.push({ name: 'medal', x: W / 2, y: -h * 1.04 * (1 - z) - h * .02, h, f: X.y - 1, piv: [.5, 1], rot: sw, lum: .72, lit: .4 });
  if (!calm && t > .8 && t < 5) for (let i = 0; i < 2; i++) if (motes.length < 160 && Math.random() < .55) { const a = Math.random() * 6.283, r = h * .30; motes.push({ x: W / 2 + Math.cos(a) * r, y: h * .66 + Math.sin(a) * r, vx: Math.cos(a) * U * .05, vy: Math.sin(a) * U * .05 - U * .04, a: 0, l: .8 + Math.random(), r: (.003 + Math.random() * .005) * U }); }
}
/* ---------- 연구실: 칠판의 모양을 보고 시작점과 방향을 정한다 ---------- */
let inked = null;          // 칠판에 그려 둔 것(무대와 주문)
function board(o, b) {
  const s = S.study; if (inked?.stage !== stage || inked.s !== s) { stage.paint('chalk', LAB.chalk(s)); inked = { stage, s, t: clock }; }
  o.sprites.push({ name: 'chalk', x: b.x + b.s / 2, y: b.y + b.s / 2, h: b.s * 1.2, a: calm ? 1 : io((clock - inked.t) / .7), lum: .72, lit: .4 });
}
function study(id) { S.study = byId[id]; S.draft = S.study.way || ''; S.soft = ''; store.set('study', id); }
const onBoard = q => { const b = guideBox(); return { x: (q.x * U - b.x) / b.s * 100, y: (q.y * U - b.y) / b.s * 100 }; };
function propose(code) { S.draft = code; S.soft = ''; clock = 0; A.sfx('chalk', { vol: .7 }); draw(); reach('[data-act=decide]'); }
// 짧게 눌렀으면 시작점을 고른 것이고, 길게 그었으면 그 선이 어느 길인지 알아본다
function traced(p) {
  let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
  if (L < .06) { const q = onBoard(p[0]), w = LAB.ways(S.study).map((e, i) => [Math.hypot(e.x - q.x, e.y - q.y), i]).sort((a, b) => a[0] - b[0])[0]; if (w[0] < 13) return ACT.begin(w[1]); S.soft = text.lab.miss; return; }
  const code = LAB.match(S.study, p.map(onBoard)); mark = { pts: p, ok: !!code, until: performance.now() + (code ? 500 : 1600) }; if (code) propose(code); else { S.soft = text.lab.lost; A.sfx('miss', { vol: .6 }); }
}
// 번호를 새긴 시작점. 고른 것은 주황으로 빛난다
function knob(c, p, r, n, on, t) {
  const k = .5 + .5 * Math.sin(t * 4 + n * 2); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p.x, p.y, r * (on ? 3.6 : 2.5 + k), on ? '255,120,50' : '255,196,120', on ? .8 : .35 + .25 * k); c.restore();
  c.save(); c.fillStyle = on ? '#ff9a4d' : 'rgba(38,21,8,.90)'; c.strokeStyle = on ? '#ffe2b0' : '#e2b064'; c.lineWidth = r * .15; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = on ? '#2a1304' : '#ffe2ae'; c.font = `700 ${(r * 1.3).toFixed(1)}px "Gowun Batang",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, p.x, p.y + r * .06); c.restore();
}
const knobs = (c, b) => LAB.ways(S.study).forEach((p, i) => knob(c, inBox(p, b), clamp(b.s * .034, 12, 19), i + 1, LAB.read(S.draft)?.[0] === i, clock));
/* ---------- 퀴즈 ---------- */
const now3 = () => S.z.list[S.z.i], still = () => { fx.stop(); A.shut(); A.hush(); $('#toast').hidden = true; auto = pend = mark = null; };          // still: 하던 시연과 효과를 멈춘다
function quizStart(wrong) { still(); S.z = { on: 'play', list: deal(S.log.seen, { wrong, mute: A.mix.mute || !A.mix.voice, lv: S.lv }), lv: S.lv, i: 0, top: false, bonus: 0, spent: 0 }; quizShow(); }
function quizShow() { clock = 0; const q = now3(); draw(); for (const x of S.z.list.slice(S.z.i, S.z.i + 2)) if (SOUNDS.includes(x.t)) A.load(voiceOf(x.s)); if (fx.has(q.s)) A.load(q.s); if (SOUNDS.includes(q.t) && q.pick === null) hear(q.s); }
function hear(id) { if (A.mix.mute) return tell(text.live.muted); utter(id, { who: 'wizard' }).then(d => { if (d === 0) tell(text.live.noFile); }); }
const quizOn = () => S.view === 'quiz' && S.z.on === 'play' && !S.modal, rights = () => S.z.list.filter(q => q.pick === q.hit).length;
// 답을 고르면 돈을 받고, 공책에 적는다: [푼 때(분), 푼 횟수, 틀린 횟수, 틀렸을 때 고른 답]
function quizPick(i) {
  const Z = S.z, q = now3(); if (!quizOn() || q.pick !== null || !q.opts[i] || q.cut.includes(i)) return; const ok = i === q.hit, [, n = 0, w = 0] = S.log.note[q.id] || [];
  q.pick = i; S.log.seen[q.id] = ok ? 1 : 0; S.log.note[q.id] = [Math.floor(Date.now() / 6e4), n + 1, w + (ok ? 0 : 1), ...(ok ? [] : [q.opts[i].s])];
  if (Z.list.length === ROUND && Z.list.every(x => x.pick !== null)) { const n = rights(); Z.top = S.log.rounds > 0 && n > S.log.best; S.log.best = Math.max(S.log.best, n); S.log.rounds++; } store.set('quiz', S.log);          // 마지막 답을 고른 순간에 바로 적는다
  if (ok) { earn(q.paid = PAY[Z.lv]); if (Z.list.length === ROUND && Z.list.every(x => x.pick === x.hit)) earn(Z.bonus = BONUS[Z.lv]); }
  A.shut(); clock = 0; draw(); reach('[data-act=znext]'); if (ok) { A.sfx('star', { vol: .75 }); A.sfx('coins', { vol: .4, wait: .12 }); cast(q.s, false, false, SOUNDS.includes(q.t)); } else A.sfx('miss', { vol: .7 });
}
function quizNext() {
  const Z = S.z; if (!quizOn() || now3().pick === null) return; still(); if (Z.i + 1 < ROUND) { Z.i++; return quizShow(); }
  quizEnd(rights() >= 7);
}
// 결과: 이번에 번 돈이 탁자 위로 쏟아진다
function quizEnd(good) { const Z = S.z, n = Z.list.reduce((k, q) => k + q.paid, 0) + Z.bonus, { g, s } = coins(n); Z.on = 'end'; Z.t = 0; spill = [...Array(g).fill('galleon'), ...Array(s).fill('sickle')]; for (const k of ['galleon', 'sickle']) stage?.sprite(k); draw(); A.sfx(good ? 'solve' : 'page', { vol: .8 }); if (n) A.sfx('coins', { vol: .8, wait: .5 }); }
// 그만두면 푼 문제까지만 결과를 보여 준다. 번 돈과 공책은 그대로 남는다
function quizQuit() { const Z = S.z, L = Z.list.filter(q => q.pick !== null); still(); Z.list = L; Z.i = 0; if (!L.length) { Z.on = 'home'; return draw(); } quizEnd(false); }
function hintBuy() { const Z = S.z, q = now3(), n = PAY[Z.lv]; if (!quizOn() || q.pick !== null || q.cut.length || !pay(n)) return; Z.spent += n; q.cut = shuffle(q.opts.map((_, i) => i).filter(i => i !== q.hit)).slice(0, 2); A.sfx('coins', { vol: .45 }); draw(); }
// 한 닢씩 떨어져 튀다가 자리를 잡는다
function shower(o, dt) {
  const Z = S.z; Z.t += dt; const n = spill.length, R = U * .20, gap = Math.min(R * .62, W * .72 / Math.max(1, n)); spill.forEach((k, i) => {
    const t = calm ? 9 : Z.t - .35 - i * .09; if (t < 0) return; const big = k === 'galleon', h = R * (big ? 1.12 : .92), x = W / 2 + (i - (n - 1) / 2) * gap, floor = H * .60 + (i % 2) * R * .20, T = .55, b = t < T ? (t / T) ** 2 : 1 - .30 * Math.abs(Math.sin((t - T) * 5.4)) * Math.exp(-(t - T) * 3.2), spin = t < T + 1.2 ? 1 : 0;
    o.sprites.push({ name: k, x, y: -h + (floor + h) * b, h, f: spin ? (t * 17 + i * 3) % 16 : 0, loop: 1, lum: .95, lit: .5, piv: [.5, .5] });
  });
}
addEventListener('keydown', e => {
  if (!quizOn() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const q = now3();
  if (/^[1-4]$/.test(e.key) && q.pick === null) { A.unlock(); quizPick(+e.key - 1); } else if (e.key === 'Enter' && q.pick !== null && !e.target.closest?.('button,a,input,select')) quizNext();
});
/* ---------- 박물관 ---------- */
// 무대에 전시품을 올려 둔 화면인지. 이때는 손과 지팡이가 보이지 않는다
const onShow = () => S.view === 'museum' && S.mu.on !== 'room';
function see(id) { if (!item(id)) return; S.mu = { ...S.mu, on: 'item', id, sec: item(id).s, new: false, b: undefined, won: undefined }; S.sure = false; go(); }
function play() { const e = item(S.mu.id); S.mu.b = clock; A.sfx(e.snd, { vol: e.vol }); }
function take(id) {
  if (!buy(id)) return; S.mu.new = true; S.mu.won = clock; S.mu.b = clock + 1.5; A.sfx('coins', { vol: .8 }); A.sfx('card', { vol: .7, wait: .25 }); draw(); const e = item(id); setTimeout(() => { if (S.mu.id === id && S.mu.new && onShow()) A.sfx(e.snd, { vol: e.vol }); }, 1500);
}
// 무대의 전시품을 눌렀을 때: 가운데 것은 움직이고, 옆의 것은 앞으로 나온다
function pat(p) { const i = touched(stage, p.x, p.y), id = front(S.mu)[i]; if (!id) return; if (S.mu.on === 'item' && !i) { if (owned(id)) { draw(); play(); } return; } A.sfx('page', { vol: .5 }); see(id); }
const voiceOf = id => A.file(id, byId[id].year !== null && A.mix.who === 'm' ? 'm' : 'w');
const warm = id => { if (fx.has(id)) A.load(id); A.load(voiceOf(id)); fx.fetch(id, stage); };          // 곧 쓸 소리와 그림을 미리 받아 둔다
let toastT = 0;
function toast(msg, col) {
  const t = $('#toast'), em = Math.max(...msg.split(' ').map(w => [...w].reduce((n, c) => n + (c > '\u1100' ? 1 : .6), 0)));          // 가장 긴 낱말이 몇 글자 너비인지. 좁은 무대에서 이름이 끊기지 않게 글자를 줄인다
  t.textContent = msg; t.style.setProperty('--m', `${(W * .84 / em).toFixed(1)}px`); t.classList.toggle('long', msg.length > (lang === 'ko' ? 16 : 22)); t.style.setProperty('--c', col); t.hidden = false; t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); toastT = performance.now() + 2100; }
function heard(t) { const h = $('#heard'); h.hidden = !t; h.textContent = t ? text.live.heard(t) : ''; }
const tell = (msg, ms = 3600) => { flash = { msg, until: performance.now() + ms }; };
voice.onheard = t => { heard(t); const mic = $('#mic'); if (mic) mic.textContent = `“${t}”`; if (wait) settle(performance.now()); };
voice.onfail = e => { S.voiceErr = e; sync(); draw(); };

/* ---------- 카메라와 입력 ---------- */
let opening = 0, lock = null;          // opening: 카메라를 켠 차례. 켜는 사이에 끄거나 다시 켜면 앞의 것은 버린다
const awake = () => { if (camOn() && !document.hidden) navigator.wakeLock?.request('screen').then(l => { if (camOn()) lock = l; else l.release(); }).catch(() => {}); };          // 카메라를 쓰는 동안에는 화면이 꺼지지 않게 한다
async function openCam(id) {
  closeCam(); const me = opening, old = () => me !== opening; S.err = ''; S.busy = 'busy'; draw();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw { name: 'Insecure' };
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(id ? { deviceId: { exact: id } } : { facingMode: 'user' }), width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    if (old()) return s.getTracks().forEach(t => t.stop());
    cam.srcObject = s; S.cam = true; await cam.play(); if (old()) return;
    s.getVideoTracks()[0].onended = () => { closeCam(); S.ready = false; S.err = 'cut'; sync(); draw(); };
    S.cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); S.camId = s.getVideoTracks()[0].getSettings().deviceId;
    if (old()) return; awake();
    if (inp() === 'finger') { if (!finger) { S.busy = 'hand'; draw(); const f = new FingerTracker(); await f.load(); finger = f; if (old()) return; } S.ready = true; }
    else if (color.color) S.ready = true; else { S.calib = true; S.picked = null; }
  } catch (e) {
    if (old()) return; S.err = text.cam[e?.name] ? e.name : camOn() ? 'noHand' : 'other'; S.ready = false;
  }
  S.busy = ''; clear(); sync(); draw();
}
function closeCam() { opening++; S.busy = ''; lock?.release().catch(() => {}); lock = null; cam.srcObject?.getTracks().forEach(t => { t.onended = null; t.stop(); }); cam.srcObject = null; S.cam = false; tip = null; tail = []; vt = -1; smooth.reset(); }
function sync() {
  const mic = S.mode === 'adv' || !!S.rec; if (mic) A.session(true);          // 아이폰에서는 마이크를 켜기 전에 바꿔 두어야 한다
  const on = !document.hidden && voiceOn() && ready() && !S.calib && !S.rec && !A.talkingNow() && (acting() || S.view === 'setup' || !!fx.now); if (on) voice.start(); else voice.stop();
  if (!mic) A.session(false); A.duck('mic', on && S.view !== 'intro' ? .3 : undefined);          // 듣는 동안에는 음악을 줄인다
}
document.addEventListener('visibilitychange', () => { sync(); awake(); });
// 다른 창에서 기록이 바뀌었으면 새로 연다. 그대로 쓰면 이 창의 예전 기록이 새 기록을 덮어쓴다
const newest = () => { if (!document.hidden && stale()) location.reload(); };
document.addEventListener('visibilitychange', newest); addEventListener('pageshow', newest); addEventListener('focus', newest);

const spot = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
let hand = null;          // 그리고 있는 손가락. 다른 손가락이 함께 닿아도 선이 튀지 않는다
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return; A.unlock(); const p = spot(e); if (S.view === 'intro') { if (gateAt > .8) gateAt = Math.max(gateAt, 4.4); return; }          // 문이 열리는 동안 누르면 건너뛴다. ‘문 열기’를 두 번 누른 것은 치지 않는다
  if (S.calib && camOn()) { const v = toVideo(p.x, p.y); S.picked = color.pick(cam, v.x, v.y); draw(); return; }
  if (S.view === 'museum') { if (S.mu.on === 'room') { hover = { x: p.x / U, y: p.y / U }; cv.setPointerCapture(e.pointerId); } else if (stage) press = p; return; }
  if (S.view === 'lab' ? busy() : S.view === 'wand' ? S.calib || busy() || wait : inp() !== 'touch' || !acting() || busy() || wait) return;
  cv.setPointerCapture(hand = e.pointerId); voice.mark(); heard(''); S.soft = ''; mark = null; A.sfx('swing', { vol: .45 });
  tip = { x: p.x / U, y: p.y / U }; drawing = [{ ...tip, t: e.timeStamp }];
});
let press = null;          // 박물관에서 전시품을 누른 자리. 화면을 밀어 올리는 손짓과 가른다
cv.addEventListener('click', e => { if (!press || !onShow() || !stage) return; const q = spot(e); if (Math.hypot(q.x - press.x, q.y - press.y) < 14) pat(q); press = null; });
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' || (S.view === 'museum' && S.mu.on === 'room')) { const p = spot(e); hover = { x: p.x / U, y: p.y / U }; }
  if (!drawing || e.pointerId !== hand) return;
  for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(q); tip = { x: p.x / U, y: p.y / U }; drawing.push({ ...tip, t: q.timeStamp }); }
});
const lift = e => { if (!drawing || e.pointerId !== hand) return; const p = drawing; drawing = null; if (S.view === 'lab') traced(p); else onEnd(p); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', e => { if (e.pointerId === hand) drawing = null; });

/* ---------- 무대 위에 덧그리는 것 ---------- */
const line = (c, p, col, w) => { if (p.length < 2) return; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x, q.y)); c.stroke(); };
const px = p => p.map(q => ({ x: q.x * U, y: q.y * U }));
// 내 지팡이의 궤적. 맞고 틀림을 알려 줄 때(col)는 누구나 알아보도록 언제나 빛줄기로 그린다
function trail(c, p, col) { if (col) TRAIL.line(c, p, col, U, clock); else TRAIL[my.trail](c, p, ray(), U, clock); }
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
  const L = text.live; if (S.view === 'intro') return ''; if (S.busy) return text.cam[S.busy]; if (S.calib) return S.picked ? L.calib2 : L.calib;
  if (flash) { if (now < flash.until) return flash.msg; flash = null; }
  if (S.view === 'book' && S.open) return text.book.still;
  if (S.view === 'lab') return busy() ? '' : drawing ? L.drawing : S.soft || (S.draft ? text.lab.check : text.lab.tap);
  if (S.view === 'wand') { if (busy() || drawing || wait) return ''; if (S.soft) return S.soft; if (inp() === 'touch') return text.wand.wave; }
  if (S.view === 'practice' && S.step === 'demo') return ''; if (busy() || (S.view === 'mission' && S.fix) || showing()) return '';
  if (S.view === 'setup') return S.ready && camOn() ? (tip ? L.seen : L.lost) : '';
  if (!acting()) return ''; if (wait) return wait.idle ? '' : L.wait;
  if (S.soft && caster.state !== 'cast') return S.soft;
  if (inp() === 'touch') return drawing ? L.drawing : S.view === 'practice' ? L.drawDot : L.drawHere;
  if (caster.state === 'pause') return ''; if (!tip) return L.lost;
  if (caster.state === 'cast') return L.cast; if (caster.state === 'armed') return voiceOn() ? L.armedV : L.armed;
  return S.view === 'practice' ? L.holdDot : L.holdAny;
}
const rest = () => { const s = my.hand === 'left' ? -1 : 1; return S.view === 'intro' ? { x: (W / 2 + Math.sin(clock * .45) * W * .26) / U, y: H * (.52 + .03 * Math.sin(clock * .9)) / U } : S.view === 'wand' ? { x: (W / 2 + s * U * .02) / U + Math.sin(clock * .8) * .01, y: H * .66 / U + Math.sin(clock * 1.3) * .008 } : { x: (W / 2 + s * U * .1) / U + Math.sin(clock * 1.1) * .012, y: H * .5 / U + Math.sin(clock * 1.7) * .012 }; };
// 지팡이 끝이 있어야 할 곳. 카메라나 손으로 그리는 점이 먼저고, 없으면 시범이나 쉬는 자세를 따른다
function aim(dt, shown) {
  const live = tip && (inp() !== 'touch' || drawing || wait || fx.now || pend), to = auto?.at ? auto.at : shown ? { x: shown.a.x / U, y: shown.a.y / U } : live ? tip : hover || rest();
  if (!pose) pose = { ...to }; const k = auto || shown || live ? 38 : 9, f = 1 - Math.exp(-dt * k); pose = { x: pose.x + (to.x - pose.x) * f, y: pose.y + (to.y - pose.y) * f }; return live;
}
// 지팡이 끝에서 떨어지는 빛 가루
function sprinkle(dt, p, rate) {
  const col = ray(), form = MOTE[my.trail]; if (prev) { const n = rate * dt, m = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < m && motes.length < 160; i++) { const q = Math.random(); motes.push({ x: prev.x + (p.x - prev.x) * q, y: prev.y + (p.y - prev.y) * q, vx: (Math.random() - .5) * .10 * U + (p.x - prev.x) * .8, vy: (Math.random() - .3) * .08 * U + (p.y - prev.y) * .8, a: 0, l: .6 + Math.random() * .8, r: (.002 + Math.random() * .0045) * U, s: q * 6.283 }); } } prev = { ...p };
  if (!motes.length) return; cx.save(); cx.globalCompositeOperation = 'lighter'; for (const q of motes) { q.a += dt; q.vy += .16 * U * dt; q.vx *= 1 - 1.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const z = 1 - q.a / q.l; if (z > 0) { glow(cx, q.x, q.y, q.r * 2.6, col, z * .7); if (form && q.s !== undefined) SHAPE[form](cx, q.x, q.y, q.r * 1.9, q.s + q.a * 1.6, col, Math.min(1, z * 1.6)); else glow(cx, q.x, q.y, q.r, '255,255,255', z); } } cx.restore(); motes = motes.filter(q => q.a < q.l);
}

/* ---------- 첫 화면: 문이 열리고 안으로 들어간다 ---------- */
let tuned = false, knocked = false, lid = 0, lidT = 0;          // lid: 첫 화면의 단추가 시작되는 높이. 제목은 그 위 빈자리에 들어가게 맞춘다
function gateStep(dt, o, P) {
  const t = gateAt; lidT -= dt; if (t === null && lidT <= 0) { lidT = .25; lid = ($('#intro.first .tongue') || $('#intro .go')).offsetTop; }
  const a = t === null ? 1 : 1 - io(t / .8), name = art('title'), [tw, th] = stage?.sprites?.[name]?.got?.px || [1180, 515], w = Math.min(W * .88, H * 1.1, 840, Math.max(60, lid - 22) * tw / th), h = w * th / tw, T = { name, x: W / 2, y: Math.max(h / 2 + 6, Math.min(H * (W < H ? .27 : .29), lid - 12 - h / 2)) - (1 - a) * U * .05, h }; $('#intro').classList.toggle('gone', t !== null);
  if (a > .01) o.sprites.push({ ...T, x: T.x + (W / 2 - P.x) * .012, y: T.y + w * .016, a: a * .62, tint: [0, 0, 0] }, { ...T, f: clamp(P.x / W) * 4, a, lum: .62, lit: .55 });      // 그림자와 글자
  if (t === null) { if (stage?.now) veiled = Math.max(0, veiled - dt * .9); return; } gateAt += dt; const f = clamp((t - .5) / 3.05); o.door = io(f);
  if (stage && !calm) { stage.focus = [.5, .40]; stage.zoom = 1 + 1.7 * io((t - 1.3) / 3.6) ** 1.4; }
  if (!tuned && t > 2.1) { tuned = true; A.music('theme'); } veiled = Math.max(io((t - 3.6) / .95), 0); if (t >= 4.7) enterHall();
}
function enterHall() { gateAt = null; if (stage) { stage.zoom = 1; stage.focus = [.5, .5]; } veiled = 1; show('home'); size(); }
async function openGate(quiet) {
  if (knocked || !S.loaded) return; knocked = true; A.setMix({ mute: !!quiet }); drawMute(); A.unlock(); tuned = false; if (!quiet) await Promise.race([A.load('gate'), new Promise(r => setTimeout(r, 900))]);
  if (!stage?.now) return enterHall(); gateAt = 0; A.sfx('gate');
}

/* ---------- 한 장면 그리기 ---------- */
function step(now, dt) {
  clock += dt; const fresh = track(now), act = acting() && !busy() && !showing();
  if (act && !wait && fresh) caster.feed(tip, now);
  if (wait) settle(now); if (pend && now >= pend.at) fire();
  if (inp() === 'touch' && tip && !drawing && !wait && !fx.now && !pend) tip = null;
  const live = camOn() && cam.videoWidth > 0, b = guideBox(), beg = S.mode === 'beg', c = cx;
  const glass = live && (S.calib || S.view === 'setup' || (S.look === 'mirror' && S.view === 'practice' && !beg && S.step !== 'demo'));   // 거울처럼 카메라를 크게 보여 줄 때

  if (auto) { auto.t += dt; const q = along(auto.s, b, swing((auto.t - .15) / auto.d)); auto.line = q.line; auto.at = { x: q.a.x / U, y: q.a.y / U }; }
  let shown = null, who = S.spell, t = clock;
  if (!busy() && !S.calib) {
    if (S.view === 'quiz') { const q = S.z.on === 'play' && now3(), sees = q && byId[q.s] && (q.pick === null ? q.t === 'move' : q.pick !== q.hit && ['move', 'shape', 'order'].includes(q.t)); if (sees) { who = byId[q.s]; shown = 1; } }
    else if (S.view === 'home') { const L = ofYear(year() || 7); who = L[Math.floor(clock / 5) % L.length]; t = clock % 5; shown = 1; }
    else if (S.view === 'lab') { if (S.draft && !drawing) { who = { pts: LAB.path(S.study, S.draft) }; shown = 1; } }
    else if (S.view === 'book') { if (S.leaf && !S.open && byId[S.leaf].pts) { who = byId[S.leaf]; shown = 1; } }
    else if (S.view === 'practice' && S.step === 'demo') shown = 1;
    else if (S.view === 'practice' && beg && S.q?.type === 'move' && !S.q.ok) { who = byId[S.q.id]; shown = 1; }
    if (shown) shown = demoAt(who, b, t);
  }
  const moving = aim(dt, shown), P = { x: pose.x * U, y: pose.y * U }, casting = !!(auto || drawing || wait || pend || caster.state === 'cast');

  // 무대: 방, 불빛, 물건, 손
  fx.side = my.hand === 'left' ? 1 : -1; const e = fx.step(W, H, dt, P), o = { tip: P, wand: my, lights: [], sprites: [], blaze: [], ex: 1, vig: .55 }, SC = playing() && SCENE[mission().id], inRoom = stage?.now && stage.now.name === stage.want; let over = null;
  power += ((casting ? 1.7 : shown ? 1.1 : S.view === 'intro' ? 1.5 : .65) - power) * (1 - Math.exp(-dt * 5)); const fl = 1 + .06 * Math.sin(clock * 13) + .05 * Math.sin(clock * 31);
  o.lights.push({ ...P, z: 1.15, col: ray(), pow: power * fl, ...(e?.tip ? { col: e.tip.col, pow: e.tip.pow, z: e.tip.z || 1.15 } : {}) });
  if (e) { o.ex = e.ex ?? 1; o.lights.push(...e.lights || []); }
  if (SC) {
    if (S.fixing) { if (fx.now && fx.now.t > S.mem.at) S.vis = Math.min(1, S.vis + dt / SC.d); } else if (S.fix) S.vis = Math.min(1, S.vis + dt / SC.d); if (S.vis > 0) S.mem.t = (S.mem.t || 0) + dt;
    if (inRoom && stage.now.name === SC.room) { S.mem.tip = P; S.mem.side = fx.side; over = SC.f(clock, S.vis, stage, S.mem); o.ex *= over.ex ?? 1; for (const k of ['w', 'clip', 'vines', 'door', 'key']) if (over[k] !== undefined) o[k] = over[k]; o.lights.push(...over.lights || []); o.sprites.push(...over.sprites || []); o.blaze.push(...over.blaze || []); noises(SC); }
  }
  if (e) { o.sprites.push(...e.sprites || []); o.blaze.push(...e.blaze || []); }
  if (S.view === 'exam' && S.x.on === 'end' && S.x.won) medal(o, dt); if (S.view === 'quiz' && S.z.on === 'end' && spill.length) shower(o, dt);
  if (onShow()) { o.arm = false; o.lights[0].pow = 0; if (inRoom) gallery(stage, o, clock, S.mu, calm); }          // 전시실에서는 지팡이 대신 전시품을 본다
  if (['lab', 'labs'].includes(S.view) && inRoom && !fx.now) board(o, b);
  const cam3 = over?.cam?.[3] ? over.cam : onShow() && S.mu.on === 'item' ? [clamp(Math.min(1, W / H / 1.6) / .56, 1, 1.6), .5, .36] : calm ? null : over?.cam || e?.cam; if (stage && (cam3 || swung)) { swung = !!cam3; const [z, x, y] = cam3 || [1, .5, .5]; stage.zoom = z; stage.focus = [x, y]; }          // 시점이 움직이는 장면과 효과. 네 번째 값이 있으면 처음부터 가까이서 보는 장면
  veil.classList.toggle('dark', S.view === 'intro' && gateAt === null); if (S.view === 'intro') gateStep(dt, o, P); else veiled = Math.max(0, veiled - dt * 1.1);
  if (S.view === 'wand') { away += ((casting || fx.now || mark ? 1 : 0) - away) * (1 - Math.exp(-dt * 7)); o.show = { x: W / 2, y: Math.max(H * .27, 88) - H * .62 * io(away), len: Math.min(W * .84, H * 1.2), rot: Math.PI / 2 - .10 }; }          // 휘두르는 동안에는 크게 띄운 지팡이가 위로 비켜 난다
  if (S.view === 'practice' && S.step === 'trace') o.ex *= .82; loadDim += ((inRoom || !stage?.now ? 1 : .2) - loadDim) * (1 - Math.exp(-dt * 7)); o.ex *= loadDim;
  if (stage && !glass) stage.frame(o, dt); veil.style.opacity = veiled; veil.hidden = veiled <= 0;

  c.clearRect(0, 0, W, H);
  if (glass) { mirror(0, 0, W, H); if (!S.calib && S.view !== 'setup') { c.fillStyle = 'rgba(14,8,4,.38)'; c.fillRect(0, 0, W, H); } }
  if (over && SC.over) SC.over(c, clock, S.vis, stage, W, H, U, over);
  if (shown) { demo(c, who, b, t, shown); if ((who === S.spell || S.view === 'book') && !chant) lit(shown.z); }
  else if (!S.calib && !busy()) {
    if (S.view === 'practice' && ready() && !beg && !showing() && !(toastT && S.news?.on)) { if (S.step === 'trace') guide(c, S.spell, b); if (inp() !== 'touch' || !drawing) startDot(c, inBox(S.spell.pts[0], b), b.s * .028, clock); }
    if (playing() && S.hint >= 3 && !S.fix) { const z = U * .32, x = my.hand === 'left' ? W - z - U * .05 : U * .05, y = U * .10, d = { x: x + z * .16, y: y + z * .15, s: z * .68 }, h = byId[answers(mission())[0]]; c.fillStyle = 'rgba(20,11,5,.80)'; c.beginPath(); (c.roundRect || c.rect).call(c, x, y, z, z, 6); c.fill(); c.strokeStyle = '#b8872f'; c.lineWidth = 2; c.stroke(); demo(c, h, d, clock, demoAt(h, d, clock)); }
  }
  if (S.view === 'lab' && inRoom && !busy()) knobs(c, b);
  if (chant) { const z = (now - chant.t0) / 1000 / chant.d; lit(z); if (z > 1.25) chant = null; }
  if (live && !glass && !beg && (playing() || task() || S.view === 'practice')) {
    const A = cam.videoHeight / cam.videoWidth, m = U * .032, room = S.view === 'practice' ? Math.max((W - b.s) / 2 + b.s * .05 - m, (H * .47 - b.s / 2 - m) / A) : W,      // 안내선 옆이나 아래의 빈자리에 맞춘다
      w = Math.min(W * .26, 210, room), h = w * A, x = my.hand === 'left' ? W - w - m : m, y = H - h - m; c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 14; c.fillStyle = '#1a0f07'; c.fillRect(x - 5, y - 5, w + 10, h + 10); c.restore(); mirror(x, y, w, h); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#f3d488'); g.addColorStop(.45, '#8a5f1d'); g.addColorStop(.6, '#e2b75c'); g.addColorStop(1, '#6d4714'); c.strokeStyle = g; c.lineWidth = 5; c.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
    if (color.last && inp() === 'sticker' && tip) { c.strokeStyle = '#ff9a4d'; c.lineWidth = 2; c.beginPath(); c.arc(x + color.last.x * w, y + color.last.y * h, 7, 0, 7); c.stroke(); }
  }

  const on = ready() || S.calib;
  if (auto) trail(c, auto.line);
  else if (on && !fx.now && (!beg || S.view === 'lab' || S.view === 'wand')) {
    if (mark && (mark.ok === null || now < mark.until)) trail(c, px(mark.pts), mark.ok === false ? '255,96,60' : mark.ok ? '160,255,200' : undefined); else if (drawing) trail(c, px(drawing)); else if (caster.state === 'cast') trail(c, px(caster.pts)); else if (inp() !== 'touch') line(c, px(tail), `rgba(${ray()},.4)`, U * .008);
  }
  fx.draw(c);
  const hide = S.calib || (glass && !tip) || S.view === 'setup' || onShow(); if (!hide) sprinkle(dt, P, casting ? 90 : shown ? 46 : moving ? 24 : 7);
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
  if (SC.hush && S.vis > .3 && !m.said.hush) { m.said.hush = 1; A.ambience(null); }
}
// 지팡이 그림은 무대에서 한 장씩 그려 채운다
function pictures() {
  for (const n of panel.querySelectorAll('canvas[data-trail]:not([data-on])')) { n.dataset.on = 1; swatch(n); } if (!stage?.thumb) return;
  for (const i of panel.querySelectorAll('img[data-wand]:not([src])')) { const u = stage.thumb(my); if (u) i.src = u; }
}
// 궤적을 고르는 단추의 그림: 물결 하나를 그 궤적으로 긋는다
function swatch(n) { const c = n.getContext('2d'), w = n.width, h = n.height, p = Array.from({ length: 40 }, (_, i) => { const t = i / 39; return { x: w * (.12 + .76 * t), y: h * (.56 - .24 * Math.sin(t * 6.283)) }; }), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b1c2c'); g.addColorStop(1, '#120a10'); c.fillStyle = g; c.fillRect(0, 0, w, h); TRAIL[n.dataset.trail](c, p, get(my, 'glow')[0], h * 1.9, 2.6); }

/* ---------- 누르는 것들 ---------- */
function go() { fx.stop(); skip(true); S.news = null; $('#toast').hidden = true; if (S.fixing) { S.fixing = false; S.vis = 0; S.mem = {}; } untape(); S.recNote = ''; A.shut(); A.hush(); clear(); motes = []; place(); sync(); draw(); }
function setMission(i) { S.m = i; S.hint = 0; S.fix = 0; S.vis = 0; S.mem = {}; S.note = ''; clock = 0; if (open(mission())) { setOpts(); answers(mission()).forEach(warm); } go(); }
// 화면을 옮긴다
function show(v) {
  if (S.view === 'book' && v !== 'book') S.open = ''; if (S.view === 'wand' && v !== 'wand') rewand(); if (v !== 'book') S.from = ''; S.view = v; S.sure = false; S.modal = ''; clock = 0; away = 0; hover = null; S.mu = { ...S.mu, new: false, b: undefined, won: undefined };
  if (v === 'lab') S.draft = S.study.way || ''; if (v === 'mission') return setMission(open(mission()) ? S.m : Math.max(0, nextMission(-1))); if (v === 'practice') { warm(S.spell.id); if (!ready() || S.step === 'quiz' || S.mode === 'beg') S.step = 'demo'; } go();
}
// 위쪽 메뉴: 언제나 그 갈래의 첫 화면부터 연다. 기록은 남지만 보던 장면, 찾던 말, 펼쳐 둔 목록은 처음으로 돌아간다. 풀다 만 퀴즈는 첫 화면에서 이어서 풀 수 있다
function tab(v) {
  S.fold = {}; S.from = S.find = S.cat = S.open = S.leaf = ''; S.part = 'preset'; S.z.on = 'home'; S.mu = { on: 'hall', id: '', sec: 'life' }; if (v === 'lab') study((untried() || S.study).id); show(FIRST[v] || v); panel.scrollTop = 0; toTop();
}
const settleOn = id => { S.spell = byId[id]; store.set('spell', id); };          // 연습할 주문을 고른다
let taping = 0;          // 녹음한 차례. 마이크를 켜는 사이에 창을 닫으면 그 녹음은 버린다
const untape = () => { if (!S.rec) return; taping++; S.rec = null; R.cancel(); };
async function record(id) {
  if (S.rec) return; const me = ++taping; A.unlock(); S.recNote = ''; S.rec = id; A.shut(); sync(); draw(); const first = !R.have.size;
  try {
    const d = await R.record(id, v => { const e = $('#level'); if (e) e.style.transform = `scaleX(${v.toFixed(3)})`; }); if (me !== taping) return;
    if (d) { if (first || A.mix.who !== 'me') A.setMix({ who: 'me', cast: true }); S.recNote = text.rec.done(byId[id].title); A.say(id, { who: 'me', done: sync }); }
  } catch (e) { if (me !== taping) return; S.recNote = recErr(e); }
  S.rec = null; sync(); draw();
}
// 되돌릴 수 없는 일은 두 번 눌러야 한다. 빠르게 이어서 누른 것은 확인으로 치지 않으므로, 막 누르다가 지워지는 일은 없다
let asked = 0;
function sure(k) { const now = performance.now(), quick = CAREFUL && now - asked < 700; asked = now; if (S.sure !== k) { S.sure = k; draw(); return false; } return !quick; }
let saved = -1e9;
const ACT = {
  open: () => openGate(false), hush: () => openGate(true),
  step(k) { S.step = k; clock = 0; go(); if (k === 'quiz') { S.q = null; newQuiz(); draw(); } },
  tab(v) { A.sfx('page', { vol: .6 }); tab(v); },
  // 언어를 바꾼다. 이미 만들어 둔 글은 지우고 다시 쓴다
  lang(k) { if (k !== lang || !chosen()) { setLang(k); S.note = S.recNote = S.logNote = S.soft = ''; S.res = S.q = null; if (S.view === 'practice') S.step = 'demo'; S.z = { on: 'home', list: [], i: 0 }; flash = null; heard(''); voice.reset(); voice.stop(); if (stage) { stage.sprite(art('title')); if (stage.want) stage.clip(stage.want).catch(() => {}); } sync(); } page(); draw(); },
  todo() { const s = todo(); if (!s) return ACT.tab('practice'); ACT.learn(s.id); },
  learn(id) { if (!can(byId[id])) return; settleOn(id); S.step = 'demo'; A.sfx('page', { vol: .5 }); show('practice'); },
  // 다음 주문: 같은 학년에서 아직 획득하지 않은 것부터
  after() { if (celebrate()) return; if (free(S.spell)) { const n = waiting()[0]; return n ? ACT.spell(n.id) : tab('lab'); } const Y = ofYear(S.spell.year), i = Y.indexOf(S.spell), L = left(S.spell.year), s = L.find(q => Y.indexOf(q) > i) || L[0] || todo() || Y[(i + 1) % Y.length]; ACT.spell(s.id); },
  // 연구실: 칠판에 올리기, 시작점 고르기, 고리 도는 방향 바꾸기, 정하기
  study(id) { study(id); A.sfx('page', { vol: .5 }); show('lab'); },
  begin(i) { const [a, v] = LAB.read(S.draft) || [-1, 0]; if (+i !== a) propose(`${i}.${LAB.closed(S.study) ? v : 0}`); },
  turn(k) { if (k.endsWith(':')) propose(LAB.turn(S.study, S.draft, parseInt(k))); },          // ‘:’이 붙은 것이 지금과 반대쪽 단추다
  // 이미 획득한 주문의 동작을 바꾸면 새 동작으로 다시 획득해야 한다
  decide() { const s = S.study; if (!S.draft) return; if (s.way && s.way !== S.draft) for (const k of ['got', 'stars', 'know']) { delete S[k][s.id]; store.set(k, S[k]); } LAB.decide(s.id, S.draft); A.sfx('star', { vol: .7 }); ACT.learn(s.id); },
  // 획득한 주문을 쓸 수 있는 미션으로
  use(id) { const L = MISSIONS.map((m, i) => i).filter(i => fits(MISSIONS[i], id) && open(MISSIONS[i])), i = L.find(i => !S.solved[MISSIONS[i].id]) ?? L[0]; if (i >= 0) S.m = i; show('mission'); },
  enter(y) { const L = MISSIONS.map((m, i) => i).filter(i => MISSIONS[i].y === +y && open(MISSIONS[i])), i = L.find(i => !S.solved[MISSIONS[i].id]) ?? L[0]; if (i === undefined) return ACT.tab('mission'); S.m = i; show('mission'); },
  exam(y) { S.x = { on: 'home', y: +y, list: [], i: 0 }; stage?.sprite('medal'); show('exam'); }, xstart: examStart, xpick: examPick, xnext: examNext, xskip() { if (task()?.pick === null && !busy()) { clear(); examMark(''); } },
  xquit() { if (S.x.list.some(q => q.pick !== null) && !sure('exam')) return; still(); ACT.exam(S.x.y); },
  mnext() { const i = nextMission(); if (i < 0 || S.solved[MISSIONS[i].id]) return ACT.tab('mission'); setMission(i); },          // 풀 수 있는 미션을 모두 풀었으면 목록으로
  skip: () => skip(),
  save() { if (performance.now() - saved < 1500) return; saved = performance.now(); download(); S.logNote = text.setup.saved; draw(); }, load() { $('#file').click(); },
  mode(k) { if (k === S.mode) return; S.mode = k; S.modal = ''; store.set('mode', k); if (k === 'beg' || S.step === 'quiz') S.step = 'demo'; S.voiceErr = S.err = ''; S.sure = false; if ((k === 'beg' || k === 'mid') && (S.cam || S.busy)) { closeCam(); S.ready = S.calib = false; } go(); },
  look(k) { S.look = k; store.set('look', k); draw(); }, pick(id) { S.open = ''; S.leaf = id; clock = 0; warm(id); A.sfx('page', { vol: .5 }); draw(); },
  zstart: k => quizStart(k === 'wrong'), zpick: i => quizPick(+i), znext: quizNext, zhear: () => hear(now3().s), zhint: hintBuy, zlv(k) { S.lv = k; store.set('quizlv', k); draw(); },
  zgo() { const i = undoneAt(); if (i < 0) return quizStart(); still(); S.z.on = 'play'; S.z.i = i; quizShow(); }, zback() { still(); if (S.z.i > 0) { S.z.i--; return quizShow(); } S.z.on = 'home'; draw(); },
  zquit() { if (S.z.list.some(q => q.pick !== null) && !sure('quiz')) return; S.sure = false; quizQuit(); },
  znotes(k) { still(); S.z.on = 'notes'; ACT.ztab(k); }, ztab(k) { S.z.tab = k; S.z.show = PAGE; draw(); }, zmore() { S.z.show = (S.z.show || PAGE) + PAGE; draw(); }, zret() { show('quiz'); },
  // 퀴즈의 결과나 공책에서 주문책으로. 돌아올 수 있게 온 곳을 적어 둔다
  peek(id) { const from = S.view === 'quiz' ? 'quiz' : ''; still(); S.fold = {}; S.find = S.cat = S.open = S.leaf = ''; S.from = from; S[PLAY.includes(byId[id]) ? 'leaf' : 'open'] = id; A.sfx('page', { vol: .5 }); show('book'); if (S.open) panel.querySelector(`.lore[data-id="${id}"]`)?.scrollIntoView({ block: 'center' }); },
  wing(k) { S.mu.sec = k; draw(); }, see(id) { A.sfx('page', { vol: .5 }); see(id); }, play() { S.mu.new = false; draw(); play(); }, buy: take, walk() { S.mu.on = 'room'; S.mu.new = false; A.sfx('whish', { vol: .7 }); go(); },
  modal(k) { S.modal = k; S.sure = false; S.recNote = ''; if (k === 'rec') S.recAt = recNow().id; draw(); }, close() { untape(); S.modal = S.recNote = ''; S.sure = false; A.shut(); sync(); draw(); },
  recsee(id) { if (S.rec) return; S.recAt = id; S.recNote = ''; draw(); dlg.querySelector('.focus')?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }, recstep(n) { const L = takes(); ACT.recsee(L[(L.indexOf(recNow()) + +n + L.length) % L.length].id); },
  answer, choose, replay, next() { if (celebrate()) return; if (free(S.spell) && !waiting().length) return tab('lab'); still(); newQuiz(); draw(); toTop(); }, remic() { S.voiceErr = ''; sync(); draw(); },
  ptab(k) { S.part = k; draw(); }, preset(i) { setWand(PRESETS[i]); draw(); }, part(a) { const [k, v] = a.split(':'); setWand({ [k]: v }); draw(); if (k === 'trail') wave(); }, undo() { rewand(); draw(); },
  // 끼워 본 부품을 한꺼번에 연다
  unlock() { const L = lack(), n = price(L) * RATE; if (!L.length || !pay(n)) return; unlock(L); setWand({ ...my }); A.sfx('coins', { vol: .8 }); A.sfx('keys', { vol: .7, wait: .35 }); toast(text.wand.opened, '#ffd98a'); draw(); },
  luck() { const o = {}; for (const k of ['wood', 'body', 'grip', 'metal', 'glow', 'trail']) o[k] = pick(Object.keys(PARTS[k]).filter(v => owns(k, v))); setWand(o); draw(); },
  trywand() { if (busy()) return; const L = SPELLS.filter(s => has(s.id) && !banned(s)), id = L.length ? pick(L).id : 'lumos'; perform(id, () => cast(id, false, false, true)); },
  spell: id => ACT.learn(id), train() { if (S.leaf) ACT.learn(S.leaf); },
  cam() { if (S.input === 'touch') { S.input = 'sticker'; store.set('input', S.input); } openCam(); },
  camoff() { closeCam(); S.ready = S.calib = false; go(); },
  input(k) { if (k === inp() && ready()) return; const on = camOn(); S.input = k; S.err = ''; store.set('input', k); S.calib = false; S.ready = false; if (k === 'touch') { closeCam(); go(); } else if (on) openCam(); else go(); },
  recal() { S.calib = true; S.picked = null; S.ready = false; go(); },
  color() { store.set('color', color.color); S.calib = false; S.ready = true; go(); },
  alias() { learn(S.res.said, S.spell.id); S.res = null; draw(); },
  show() { clear(); tip = inp() === 'touch' ? null : tip; cast(S.spell.id); },
  // 발음 듣기는 언제나 마법사 목소리로 들려준다(내 녹음은 녹음 칸에서 듣는다)
  speak(id) { if (id) return hear(id); if (A.mix.mute) return tell(text.live.muted); utter(S.view === 'book' ? S.leaf : S.spell.id, { who: A.mix.who === 'm' ? 'm' : 'w' }).then(d => { if (d) chant = { t0: performance.now(), d }; else if (d === 0) tell(text.live.noFile); }); },
  who(k) { if (k === 'off') A.setMix({ cast: false }); else { A.setMix({ who: k, cast: true }); if (S.view === 'setup') utter(k === 'me' ? PLAY.find(s => R.got(s.id))?.id || 'lumos' : 'lumos'); } S.recNote = ''; draw(); },
  rec: record, recstop: () => R.stop(), recplay(id) { voice.stop(); A.say(id, { who: 'me', done: sync }); },
  async recwipe() { if (!sure('rec')) return; S.sure = false; await R.clear(); if (A.mix.who === 'me') A.setMix({ who: 'w' }); S.recNote = ''; draw(); },
  hint() { S.hint++; clock = S.hint > 2 ? 0 : clock; draw(); }, m(i) { if (!open(MISSIONS[+i])) return; A.sfx('page', { vol: .5 }); S.m = +i; show('mission'); },
  wipe() { if (!sure('all')) return; S.sure = false; S.log = { seen: {}, note: {}, best: 0, rounds: 0 }; put(0); store.set('gift', 0); setOwn([]); forget(); S.z = { on: 'home', list: [], i: 0 }; for (const k of ['stars', 'solved', 'got', 'know']) { S[k] = {}; store.set(k, {}); } S.pass = {}; store.set('exam', {}); LAB.clear(); S.study = untried(); S.draft = ''; S.m = 0; S.q = null; S.logNote = ''; S.spell = SPELLS[0]; store.set('spell', S.spell.id); store.set('quiz', S.log); draw(); },
};
const QUIET = ['open', 'hush', 'tab', 'todo', 'train', 'see', 'play', 'buy', 'walk', 'unlock', 'zhint', 'trywand', 'speak', 'rec', 'recplay', 'recstop', 'spell', 'pick', 'm', 'answer', 'choose', 'replay', 'zpick', 'zhear', 'peek', 'skip', 'learn', 'enter', 'mnext', 'study', 'begin', 'turn', 'decide', 'use', 'xpick', 'xnext', 'xskip'];      // 스스로 소리를 내는 단추
// 화면이 막 바뀌었으면 누른 것을 받지 않는다. 늘 같은 자리에 있는 위쪽 메뉴와, 이어서 누르게 되는 단추(앞뒤 넘기기, 연습 단계)는 받는다. 글쇠로 누른 것(detail이 0)은 가리지 않지만, 누르고 있어서 되풀이되는 것은 한 번으로 친다
const STAY = ['step', 'zback'], beat = { t: -1e9, x: 0, y: 0, from: 0 }; let tapped = null;
addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button,summary')) e.preventDefault(); });
addEventListener('click', e => {
  const b = e.target.closest?.('button'), was = tapped, now = tapped = b ? { act: b.dataset.act, turn: !!b.closest('.turn') } : null;
  if (!e.detail) return; const at = performance.now(); if (at - beat.t > 350 || Math.hypot(e.clientX - beat.x, e.clientY - beat.y) > 40) beat.from = at; Object.assign(beat, { t: at, x: e.clientX, y: e.clientY });
  if (!CAREFUL || !justTurned(beat.from) || b?.closest('#bar') || (was && now && ((now.turn && was.turn) || (now.act === was.act && STAY.includes(now.act))))) return;
  e.preventDefault(); e.stopPropagation();
}, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; A.unlock(); const k = b.dataset.act; if (!['wipe', 'recwipe', 'zquit', 'xquit'].includes(k)) S.sure = false; if (!QUIET.includes(k)) A.sfx('tap', { vol: .55 }); ACT[k](b.dataset.arg);
});
panel.addEventListener('change', e => {
  const t = e.target; if (t.dataset.sel === 'cam') openCam(t.value); if (t.dataset.sel === 'cat') { S.cat = t.value; sift(); } if (t.dataset.chk === 'castAdv') A.setMix({ castAdv: t.checked }); if (t.dataset.vol && t.dataset.vol !== 'music') { if (t.dataset.vol === 'fx') A.sfx('tap'); else utter('lumos'); }
});
// 주문책에서 한 줄을 펼치면 다른 줄은 접는다. 시범은 정확한 주문만 보여 준다
panel.addEventListener('toggle', e => { const d = e.target; if (d.classList?.contains('yr')) { S.fold[d.dataset.y] = d.open; return; } if (!d.classList?.contains('lore')) return; if (d.open) { const had = S.open; S.open = d.dataset.id; unfold(S.open); if (!had) { S.leaf = ''; panel.querySelector('.now')?.remove(); } A.sfx('page', { vol: .5 }); } else if (S.open === d.dataset.id) S.open = ''; }, true);
panel.addEventListener('input', e => { const t = e.target; if (t.id === 'find') { S.find = t.value; return sift(); } if (!t.dataset.vol) return; t.style.setProperty('--v', t.value + '%'); A.unlock(); A.setMix({ [t.dataset.vol]: t.value / 100 }); });
dlg.addEventListener('toggle', e => { const d = e.target; if (d.classList?.contains('yr')) S.fold[d.dataset.y] = d.open; }, true);
// 창은 바깥을 누르거나 Esc를 눌러도 닫힌다
dlg.addEventListener('click', e => { if (e.target === dlg) ACT.close(); }); dlg.addEventListener('cancel', e => { e.preventDefault(); ACT.close(); }); dlg.addEventListener('close', () => { if (S.modal && !dlg.open) ACT.close(); });
$('#bar').addEventListener('click', e => {
  if (e.target.closest('#mute')) { A.unlock(); A.setMix({ mute: !A.mix.mute }); drawMute(); return; }
  const v = e.target.closest('[data-view]')?.dataset.view; if (!v) return; A.unlock(); ACT.tab(v);
});

/* ---------- 브라우저의 뒤로 가기 ---------- */
// 안쪽 화면 → 그 갈래의 첫 화면 → 앱의 첫 화면 → 앱 밖. 창이 떠 있으면 창만 닫는다. 화면이 깊어질 때 브라우저에 한 걸음씩 남겨 둔다
const inner = () => ['practice', 'lab', 'mission', 'exam'].includes(S.view) || (S.view === 'quiz' && S.z.on !== 'home') || (S.view === 'museum' && S.mu.on !== 'hall') || (S.view === 'book' && !!S.from), outer = () => ['intro', 'home'].includes(S.view);
let steps = history.state?.n || 0; history.scrollRestoration = 'manual';          // 화면마다 맨 위로 올리는 일은 앱이 한다(toTop)
function deepen() { const d = (outer() ? 0 : inner() ? 2 : 1) + (S.modal ? 1 : 0); try { while (steps < d) { history.pushState({ n: steps + 1 }, ''); steps++; } } catch {} }
addEventListener('click', deepen);
addEventListener('popstate', e => {
  const n = e.state?.n || 0, on = n > steps; steps = n; if (on) return;          // 앞으로 가기는 받지 않는다
  if (showing()) skip(); else if (S.modal) ACT.close(); else if (S.view === 'museum' && S.mu.on === 'room') see(S.mu.id); else if (S.view === 'book' && S.from) ACT.zret();
  else if (inner()) tab(TAB[S.view] || S.view); else if (!outer()) show('home'); else return history.go(-steps - 1);          // 첫 화면에서는 앱 밖으로 나간다
  deepen();
});

// 저장해 둔 기록 불러오기
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ok = await read(f); if (ok) { S.m = Math.max(0, nextMission(-1)); if (!has(S.spell.id)) S.spell = todo() || S.spell; rewand(); }
  S.draft = S.study.way || ''; S.logNote = ok ? text.setup.loaded(SPELLS.filter(s => has(s.id)).length) : text.setup.bad; if (S.view !== 'setup') tell(S.logNote, 6000); draw();
});

/* ---------- 시작 ---------- */
// 3D를 쓸 수 없는 기기에서는 같은 그림을 평면으로 보여 준다(flat.js). 3D가 자꾸 끊기는 기기도 평면으로 넘긴다
let falls = 0;
async function build() {
  const old = $('#gl');          // 새 무대가 다 준비될 때까지 예전 그림을 그대로 둔다
  const load = async (file, name) => { const m = await import(file), n = old.cloneNode(); old.after(n); try { const s = new m[name](n, Q.get('gl') === '1'); s.calm = calm; await s.load(); return s; } catch (e) { n.remove(); throw e; } };
  let s = null; if (Q.get('gl') !== '0' && falls < 3) try { s = await load('./stage3d.js', 'Stage'); } catch (e) { console.warn('3D 무대를 만들지 못했습니다', e); } s ||= await load('./flat.js', 'Flat');
  s.onheavy = () => { falls = 9; build().then(draw, console.warn); };
  s.onlost = () => { falls++; const again = () => document.hidden ? document.addEventListener('visibilitychange', again, { once: true }) : build().then(draw, console.warn); setTimeout(again, 400); };
  s.size(W, H); s.sprite(art('title')); await s.enter(roomOf()); stage = s; size(); s.enter(roomOf()); old.remove();
}
function opened(err) {
  S.loaded = true; page(); for (const k of ['open', 'hush']) $(`#intro [data-act=${k}]`).disabled = false; if (err) { console.warn(err); $('#intro .note').textContent = text.intro.fail; }
  if (stage) for (const r of ['great', 'hall']) stage.clip(r).catch(() => {});
}
function frame(now) { if (!stop) requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; step(now, dt); }
let stop = false; new ResizeObserver(size).observe(cv); size(); page(); draw(); if (window.early) ACT.lang(window.early); window.early = null; R.list().then(draw); visit().then(came); requestAnimationFrame(frame); build().then(() => opened(), opened);
if (Q.has('test')) window.app = { S, A, R, fx, wand: { my, PARTS, PRESETS, setWand, get }, caster, show, go, ACT, get stage() { return stage; }, get pose() { return pose; }, get busy() { return busy(); }, hold() { stop = true; }, tick: (dt = 1 / 30) => step(performance.now(), dt), set clock(v) { clock = v; }, get clock() { return clock; }, set gateAt(v) { gateAt = v; }, get gateAt() { return gateAt; }, set hover(v) { hover = v; }, color, toast };
