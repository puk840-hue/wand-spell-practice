// 옆 종이(패널)에 적히는 내용. 글은 모두 lang/*.js의 t에서 온다
import { SPELLS, LAB, PLAY, ALL, YEARS, byId, ofYear } from './spells.js';
import { MISSIONS } from './missions.js';
import { Voice } from './voice.js';
import { mix } from './audio.js';
import { got as taped } from './record.js';
import { S, NEED, MODES, inp, ready, voiceOn, mission, has, can, count, left, full, opened, year, ahead, todo, answers, open, nextMission, undone, cleared, passed, task, fits, free, banned, found, waiting, untried } from './state.js';
import { LEVELS, levelOf, mine, spots, route, read, closed } from './lab.js';
import { TEST } from './exam.js';
import { t, lang, chosen, PACKS } from './lang.js';
import { esc, btn, seg, top, stars, rune, sketch, soft, glue, LOCK, ICON } from './bits.js';
import { MODAL, recLive } from './modals.js';
import { quiz } from './quizui.js';
import { wand } from './wandui.js';
import { museum } from './museumui.js';
import { owned } from './museum.js';
import { visits } from './visits.js';

const $ = q => document.querySelector(q), panel = $('#panel'), dlg = $('#modal'), sheet = dlg.querySelector('.mbody');
// 찾기: 글자를 낱자로 풀어 견주면 ‘루모’를 치는 도중의 ‘룸’도 ‘루모스’를 찾는다
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' '), JONG = ' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ');
const flat = t => [...t.toLowerCase()].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] + JUNG[Math.floor(k % 588 / 28)] + JONG[k % 28] : /[\s.,’‘]/.test(c) ? '' : c; }).join('');
const key = s => esc(`${flat(s.title)}|${flat(s.name)}|${flat(s.effect)}`);
// 연습할 수 있는 주문을 학년별로. 획득한 주문은 금빛, 아직인 주문은 흐리게, 열리지 않은 학년의 주문은 자물쇠로 그린다
const cell = (s, act) => { const off = act !== 'pick' && !can(s); return btn(act, `${off ? LOCK : rune(s)}<span>${soft(s.title)}</span>${stars(S.stars[s.id])}`, { arg: s.id, on: act === 'pick' ? S.leaf === s.id : S.view !== 'quests' && s === S.spell, off, cls: has(s.id) ? 'got' : 'not', label: `${s.title}. ${off ? t.school.key(s.year) : has(s.id) ? t.school.got : t.school.not}. ${t.stars(S.stars[s.id] || 0)}` }); };
const tally = y => { const L = ofYear(y); return `${L.filter(s => has(s.id)).length} / ${L.length}`; };
const yearHead = y => `<span>${t.year(y)}</span> <small${y ? '' : ' class="br"'}>${t.theme[y]}</small><b>${tally(y)}</b>`;
const fold = (key, head, body, on) => `<details class="yr" data-y="${key}"${S.fold[key] ?? on ? ' open' : ''}><summary>${head}</summary>${body}</details>`;
const cells = (L, act) => `<div class="list${L.length === 6 ? ' six' : ''}">${L.map(s => cell(s, act)).join('')}</div>`;
// 아직 열리지 않은 학년 한 줄
const shut = y => `<p class="shut">${LOCK}<b>${t.year(y)}</b><span>${t.school.key(y)}</span></p>`;
// 연구실에서 시작점과 방향을 정한 주문들. 하나도 없으면 나오지 않는다
const own = act => { const L = mine(); return L.length ? fold(act === 'pick' ? 'blab' : 'lab', `<span>${t.lab.own}</span> <small class="br">${t.lab.ownText}</small><b>${L.filter(s => has(s.id)).length} / ${L.length}</b>`, cells(L, act), false) : ''; };
const list = act => [...YEARS, 0].map(y => act !== 'pick' && !opened(y) && !ofYear(y).some(s => has(s.id)) ? shut(y) : fold(act === 'pick' ? `b${y}` : `${y}`, yearHead(y), cells(ofYear(y), act), act !== 'pick' && y === year())).join('') + own(act);
const err = () => S.err ? `<p class="warn" role="alert">${esc(t.cam[S.err] || S.err)}</p>` : '';
const fan = () => `<p class="dim">${t.fan}</p>`, maker = () => `${t.by} <b translate="no">@ppang_sem</b>`;
const guests = () => visits.ok ? t.visits(visits.today.toLocaleString('en'), visits.total.toLocaleString('en')) : '';
export const came = () => document.querySelectorAll('.visits').forEach(e => { e.textContent = guests(); });
export const ols = s => `<ol>${(s.way ? t.lab.steps(route(s, s.way)) : s.steps).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;          // 직접 정한 주문은 고른 시작점과 방향으로 설명을 만든다

// 연습 수준 네 가지를 한 줄로. 자세한 설명은 창으로 띄운다
const levels = (h, title) => `<div class="lvh"><${h}>${title}</${h}>${btn('modal', t.mode.help, { arg: 'levels', cls: 'mini' })}</div><div class="lvs" role="group" aria-label="${t.mode.title}">${MODES.map(k => btn('mode', `<b>${t.mode[k].name}</b><span>${t.mode[k].do}</span>`, { arg: k, on: S.mode === k })).join('')}</div>`;
const choices = (act, opts, out, hit) => `<div class="choices">${opts.map(id => btn(act, byId[id].title, { arg: id, cls: hit === id ? 'hit' : out.includes(id) ? 'out' : '', off: !!hit || out.includes(id) })).join('')}</div>`;
// 외치는 소리: 한국어는 한글 이름을 글자마다, 영어는 발음을 마디마다 밝힌다
const beats = s => lang === 'ko' ? [...s.title] : s.pron.match(/[^- ]+[- ]?|[- ]/g);
const chant = (s, live) => `<p class="kr${live ? ' live' : ''}" aria-label="${lang === 'ko' ? s.title : s.pron}">${beats(s).map(c => c === ' ' ? ' ' : `<span${live ? '' : ' class="on"'}>${c}</span>`).join('')}</p>`;

// 홈 화면에 추가해서 연 앱은 아이폰에서 기록을 브라우저와 따로 저장한다. 하던 기록이 사라진 줄 알지 않도록, 기록이 하나도 없으면 옮기는 방법을 알려 준다
const ALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const fresh = () => ALONE && ![S.got, S.stars, S.solved, S.pass, S.log.seen].some(o => Object.keys(o).length) ? `<div class="card"><h3>${t.home.lost}</h3><p>${t.home.move}</p>${btn('load', t.setup.load)}</div>` : '';

// 다음에 할 일 하나를 큰 단추로: 주문 익히기 → 미션 풀기 → 시험 보기 → 다음 학년
function onward() {
  const a = ahead(), N = t.next;
  if (a.k === 'spell') return btn('todo', a.y ? N.spell(a.s.title) : N.dark, { cls: 'go' });
  if (a.k === 'mission') return btn('enter', N.mission(a.y, a.n), { arg: a.y, cls: 'go' });
  if (a.k === 'exam') return btn('exam', N.exam(a.y), { arg: a.y, cls: 'go' });
  return S.view === 'school' ? '' : btn('tab', N.free, { arg: 'practice', cls: 'go' });
}
// 이번 학년이 어디까지 왔는지: 주문 → 미션 → 시험
function path(y) {
  const N = t.next, L = ofYear(y), M = MISSIONS.filter(m => m.y === y), a = L.filter(s => has(s.id)).length, b = M.length - undone(y), at = a < L.length ? 0 : b < M.length ? 1 : 2;
  return `<ol class="path">${[[N.step[0], `${a} / ${L.length}`], [N.step[1], `${b} / ${M.length}`], [N.step[2], S.pass[y] === undefined ? N.none : `${S.pass[y]} / ${TEST}`]].map(([n, v], i) => `<li class="${i < at ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}><b>${n}</b><span>${v}</span></li>`).join('')}</ol>`;
}

// 방금 주문을 획득했을 때, 그리고 한 학년의 주문을 모두 모았을 때
function gained() {
  const n = S.news, y = n.y, s = byId[n.id], won = `<div class="card won" role="status"><h3>${t.school.card}</h3><p><b>${s.title}</b>${lang === 'ko' ? ` <span lang="en">${s.name}</span>` : ''}. ${t.school.slot}</p>`;
  if (free(s)) { const use = MISSIONS.some(m => fits(m, s.id) && open(m)), w = waiting()[0]; return `${won}${use ? `<p>${t.lab.useText}</p>` : ''}</div><div class="row">${use ? btn('use', t.lab.use, { arg: s.id, cls: 'go' }) : ''}${w ? btn('spell', t.school.next, { arg: w.id, cls: use ? '' : 'go' }) : ''}${untried() ? btn('tab', t.lab.back, { arg: 'lab', cls: use || w ? '' : 'go' }) : ''}</div>`; }
  return `${won}${y ? `<p>${t.school.opened(y)}</p>` : ''}</div><div class="row">${y ? btn('enter', t.school.enter(y), { arg: y, cls: 'go' }) : todo() ? btn('todo', t.school.next, { cls: 'go' }) : ''}</div>`;
}
// 아직 획득하지 않았을 때 알려 주는 한 줄
const need = s => has(s.id) ? '' : `<p class="need"><b>${t.school.not}</b> ${t.school.how[S.mode]}</p>${S.mode === 'beg' ? pips(s) : ''}`;
const pips = s => { const n = Math.min(NEED, S.know[s.id] || 0); return `<p class="pips" role="img" aria-label="${t.practice.learned} ${t.school.count(n)}">${Array.from({ length: NEED }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}<span>${t.practice.learned} ${t.school.count(n)}</span></p>`; };

function prep() {
  const P = t.prep;
  if (S.calib) return `<div class="card"><h3>${P.pick}</h3><p>${P.pickText}</p>${S.picked ? `<p><span class="swatch" style="background:hsl(${S.picked.h.toFixed()} ${(S.picked.s * 100).toFixed()}% ${(S.picked.v * (1 - S.picked.s / 2) * 100).toFixed()}%)"></span>${S.picked.warn ? `<span class="warn">${t.cam[S.picked.warn]}</span>` : P.clear}</p><p class="dim">${P.redo}</p>${btn('color', P.set, { cls: 'go' })}` : ''}</div>`;
  return `<div class="card"><h3>${P.title}</h3><p>${inp() === 'finger' ? P.finger : P.sticker}</p>${err()}<div class="row">${btn('cam', S.busy ? P.busy : P.on, { cls: 'go', off: !!S.busy })}${S.mode === 'adv' ? btn('input', P.draw, { arg: 'touch' }) : btn('mode', P.to1, { arg: 'mid' })}</div><p class="dim">${P.local}${S.mode === 'adv' ? ` ${P.cloud}` : ''}</p></div>`;
}
function checks() {
  const r = S.res, C = t.check, row = (v, name, d) => `<li class="${v === true ? 'ok' : v === false ? 'no' : 'wait'}">${ICON[v === true ? 'ok' : v === false ? 'no' : 'wait']}<b>${name}</b><span>${d}</span></li>`;
  return `<ul class="checks" aria-live="polite">${row(r?.shape, C.shape, r ? (r.shape ? C.score(r.score) : esc(r.why)) : C.yet)}${row(r ? r.dir : null, C.dir, r ? (r.dir ? C.ok : r.dir === false ? esc(r.why) : C.later) : C.yet)}${S.mode !== 'adv' ? '' : row(r ? r.voice : null, C.voice, !voiceOn() ? C.skip : r ? (r.voice ? C.ok : r.shape && r.dir ? esc(r.why) + (r.said ? ` ${esc(C.heard(r.said))}` : '') : r.said ? esc(C.heard(r.said)) : C.silent) : C.yet)}</ul>`;
}
export const recErr = e => t.rec.err[e?.name] || t.rec.err.other;
function recCard(s) {
  const on = S.rec === s.id, own = taped(s.id), R = t.rec;
  return `<div class="card rec"><h3>${R.title}</h3>${on ? recLive(s) : `<p>${own ? (mix.who === 'me' ? R.mine : R.kept) : R.none}</p>${S.recNote ? `<p class="hint" role="status">${esc(S.recNote)}</p>` : ''}<div class="row">${own ? `${btn('recplay', R.play, { arg: s.id })}${btn('rec', R.again, { arg: s.id })}${mix.who === 'me' ? btn('who', R.wizard, { arg: 'w' }) : btn('who', R.me, { arg: 'me' })}` : btn('rec', R.go, { arg: s.id })}</div>`}</div>`;
}
const soundCard = () => {
  const N = t.sound, R = t.rec, bar = (k, name) => `<label class="vol"><span>${name}</span><input type="range" min="0" max="100" step="5" value="${Math.round(mix[k] * 100)}" data-vol="${k}" style="--v:${Math.round(mix[k] * 100)}%"></label>`, n = PLAY.filter(s => taped(s.id)).length;
  return `<div class="card"><h3>${N.title}</h3>${bar('music', N.music)}${bar('fx', N.fx)}${bar('voice', N.voice)}</div>
<div class="card"><h3>${N.who}</h3>${seg('who', mix.cast ? mix.who : 'off', ['w', 'm', 'me', 'off'].map(k => [k, N[k]]))}<p class="dim">${mix.cast ? `${N.ai} ` : ''}${mix.cast && mix.who === 'me' ? `${N.rest} ` : ''}${N.adv}</p><label><input type="checkbox" data-chk="castAdv"${mix.castAdv ? ' checked' : ''}${mix.cast ? '' : ' disabled'}>${N.advOn}</label></div>
<div class="card"><h3>${R.all}</h3><p>${R.sum(n, PLAY.length)}</p><p class="dim">${R.local}</p>${btn('modal', R.enter, { arg: 'rec', cls: 'go' })}</div>`;
};

/* ---------- 주문책 ---------- */
// 주문책에만 있는 주문 한 줄. 펼치면 자세한 내용이 나온다
const from = s => esc(s.src < 0 ? t.wiki : t.src[s.src]);
const detail = s => { const B = t.book; return `${s.pron ? `<p><b>${s.guess ? B.guess : B.pron}</b> ${esc(s.pron)}</p>` : ''}<div class="ref">${s.path ? sketch(s.path) : ''}<div><b>${B.move}</b>${ols(s)}</div></div><p class="dim">${s.path ? B.half : B.none} ${B.from(from(s))}</p><div class="row">${btn('speak', t.practice.hear, { arg: s.id })}${LAB.includes(s) ? btn('study', t.lab.go, { arg: s.id }) : ''}</div>`; };
const entry = s => `<details class="lore" data-id="${s.id}"${S.open === s.id ? ' open' : ''}><summary><b>${esc(s.title)}</b>${lang === 'ko' ? `<i lang="en">${esc(s.name)}</i>` : ''}<span>${esc(s.effect)}</span></summary><div class="body">${S.open === s.id ? detail(s) : ''}</div></details>`;
// 찾는 말이나 갈래를 고르면 차례 대신 맞는 주문만 보여 준다. 글자를 치는 동안 입력 칸을 다시 만들지 않아야 한글 입력이 끊기지 않는다
export function sift() {
  const w = flat(S.find.trim()), on = !!(w || S.cat), L = on ? ALL.filter(s => (!S.cat || s.cat === S.cat) && (!w || key(s).includes(w))) : [], can = L.filter(s => PLAY.includes(s)), more = L.filter(s => !PLAY.includes(s));
  $('#hits').innerHTML = on ? `${can.length ? cells(can, 'pick') : ''}${more.length ? `<div>${more.map(entry).join('')}</div>` : ''}` : ''; $('#toc').hidden = on; $('#hits').hidden = !on;
  $('#found').textContent = on ? t.book.found(L.length) : ''; $('#found').hidden = !on;
}
export function unfold(id) { panel.querySelectorAll('.lore[open]').forEach(e => { if (e.dataset.id !== id) e.open = false; }); const e = panel.querySelector(`.lore[data-id="${id}"]`), b = e?.querySelector('.body'); if (b && !b.innerHTML) b.innerHTML = detail(byId[id]); return e; }

/* ---------- 시험과 미션 ---------- */
// 학년 메달. 아직 받지 못한 것은 그림자만 보인다
const medal = (y, own = passed(y)) => `<i class="medal${own ? '' : ' no'}" style="--i:${y - 1}" role="img" aria-label="${own ? t.exam.has(y) : t.exam.none(y)}"></i>`;
// 한 학년의 미션을 다 풀면 나오는 시험 단추
const sitting = y => cleared(y) ? btn('exam', `${medal(y)}<span>${passed(y) ? t.exam.done(y) : t.exam.go(y)}</span>`, { arg: y, cls: 'sit' }) : `<p class="dim">${full(y) ? t.exam.left(y, undone(y)) : t.school.locked(y, left(y).length)}</p>`;
// 나온 주문마다 한 줄. 누르면 연습이나 주문책으로 간다
export const marks = (L, act, say) => `<div class="score">${L.map(([s, ok]) => btn(act, `${ICON[ok ? 'ok' : 'no']}<b>${esc(s.title)}</b><span>${esc(s.effect)}</span>`, { arg: s.id, cls: ok ? 'ok' : 'no', label: say(ok, s.title, s.effect) })).join('')}</div>`;
// 미션 번호. 학년마다 한 줄이고, 잠긴 학년은 무엇을 하면 열리는지만 알려 준다
const seals = () => [...YEARS, 'lab'].map(y => {
  const L = MISSIONS.map((m, i) => ({ m, i })).filter(x => x.m.y === y), lab = y === 'lab'; if (!L.length) return ''; if (!lab && !opened(y) && !L.some(x => open(x.m))) return shut(y);
  return `<div class="yrow"><h3 class="yh">${lab ? t.mission.lab : t.year(y)} <small>${lab ? t.mission.labSub : t.theme[y]}</small></h3><div class="list seals">${L.map(({ m, i }, k) => open(m) ? btn('m', `<b${S.solved[m.id] ? ' class="seal"' : ''}>${k + 1}</b>${stars(S.solved[m.id])}`, { arg: i, label: t.mission.label(y, k + 1, t.missions[m.id].title, S.solved[m.id]) }) : btn('m', LOCK, { off: true, cls: 'lock', label: t.mission.lock })).join('')}</div>${lab ? L.every(x => open(x.m)) ? '' : `<p class="dim">${t.mission.labHow}</p>` : opened(y) ? sitting(y) : `<p class="dim">${t.school.key(y)}</p>`}</div>`;
}).join('').replace(/(<p class="shut">.*?<\/p>)+/g, '<div class="years">$&</div>');          // 잠긴 학년은 한데 모아 촘촘히 적는다

const VIEW = {
  intro: () => '',
  home() {
    const y = year(), H = t.home;
    return `${levels('h2', t.mode.ask)}${onward()}${fresh()}
<div class="card"><h3>${y ? `${t.year(y)} <small>${t.theme[y]}</small>` : t.school.all}</h3>${y ? `${path(y)}<div class="list six">${ofYear(y).map(s => cell(s, 'learn')).join('')}</div>` : ''}<div class="medals">${YEARS.map(y => medal(y)).join('')}</div></div>
<div class="card"><h3>${H.sofar}</h3><dl class="tally"><dt>${t.school.spells}</dt><dd>${count()} / ${SPELLS.length}</dd><dt>${t.lab.tally}</dt><dd>${found()} / ${LAB.length}</dd><dt>${t.school.missions}</dt><dd>${MISSIONS.filter(m => S.solved[m.id]).length} / ${MISSIONS.length}</dd><dt>${t.exam.medals}</dt><dd>${YEARS.filter(passed).length} / ${YEARS.length}</dd></dl></div>
<div class="card mywand"><img data-wand alt="" width="300" height="120">${btn('tab', H.wand, { arg: 'wand' })}</div><p class="by">${maker()}</p>${fan()}<p class="visits">${guests()}</p>`;
  },
  wand, quiz, museum,
  // 연습 탭의 첫 화면: 다음에 할 일과 학년별 주문
  school() {
    const y = year(), N = t.school;
    return `<div><h2>${N.title}</h2><p>${y ? N.now(y) : N.all}</p></div>${onward()}${y ? path(y) : ''}<div class="years">${list('spell')}</div><p class="dim">${N.rule}</p>`;
  },
  guess() {          // 초급의 문제 풀기
    const q = S.q, s = byId[q.id], P = t.practice, won = q.ok && S.news?.on;
    return `${top(t.back.practice, 'tab', 'practice')}${seg('step', 'quiz', [['demo', P.see], ['quiz', P.ask]])}<h2>${q.type === 'move' ? P.qMove : q.type === 'fx' ? P.qFx : esc(s.ask)}</h2>${choices('answer', q.opts, q.out, q.ok && q.id)}
${q.note ? `<p class="hint" role="status">${esc(q.note)}</p>` : ''}${q.ok ? `<div class="card" role="status"><h3>${P.right}</h3><p>${s.title}. ${s.effect}.</p>${has(s.id) ? '' : `${pips(s)}${q.out.length ? `<p class="dim">${P.late}</p>` : ''}`}</div>${won ? gained() : btn('next', P.nextQ, { cls: 'go' })}` : q.type === 'fx' ? btn('replay', P.replay) : ''}<p class="dim">${q.y === null ? `${t.lab.tally} ${found()} / ${LAB.length}` : `${t.year(q.y)} ${t.school.spells} ${tally(q.y)}`}</p>`;
  },
  practice() {
    if (S.mode === 'beg' && S.step === 'quiz' && S.q) return VIEW.guess();
    const P = t.practice, beg = S.mode === 'beg', s = S.spell, r = S.res, demoing = S.step === 'demo', star = S.stars[s.id] || 0, won = r?.ok && S.news?.on;
    const next = S.step === 'trace' ? P.nowSolo : star >= 3 ? P.perfect : S.mode === 'mid' ? P.try2 : S.mode === 'cam' ? P.tryAdv : P.aim;
    return `${top(t.back.practice, 'tab', 'practice', stars(star))}<div>${lang === 'ko' ? `<h2 lang="en">${s.name}</h2>` : `<h2>${s.name}</h2>`}${chant(s, demoing)}<p>${s.effect}.</p></div>
${seg('step', S.step, beg ? [['demo', P.see], ['quiz', P.ask]] : [['demo', P.demo], ['trace', P.trace], ['solo', P.solo]])}
${demoing ? `${ols(s)}${need(s)}${beg ? btn('step', P.ask, { arg: 'quiz', cls: 'go' }) : btn('step', S.mode === 'mid' ? P.trace : P.swing, { arg: 'trace', cls: 'go' })}` : !ready() ? prep() : `${checks()}${won ? gained() : r?.ok ? `<p class="big">${r.up ? P.star : P.fired} ${next}</p><div class="row">${S.step === 'trace' ? btn('step', P.solo, { arg: 'solo', cls: 'go' }) : btn('after', P.next, { cls: 'go' })}${S.mode === 'mid' && S.step === 'solo' && star < 3 ? btn('mode', P.to2, { arg: 'cam' }) : ''}</div>` : need(s)}${r && r.shape && r.dir && r.voice === false && r.said ? btn('alias', esc(P.learn(r.said))) : ''}`}
<div class="row">${btn('speak', P.hear)}${S.stars[s.id] ? btn('show', P.again) : ''}</div>
${banned(s) ? `<p class="dim">${t.school.dark}</p>` : ''}${free(s) ? `<p class="dim">${t.lab.yours}</p>${btn('study', t.lab.change, { arg: s.id })}` : ''}${S.mode === 'adv' && !demoing && !voiceOn() ? `<p class="warn">${t.ear[S.voiceErr] || P.noEar} ${P.moveOnly}</p>` : ''}${recCard(s)}<p class="dim">${free(s) ? t.lab.src(from(s)) : P.src(from(s))}</p>`;
  },
  // 연구실 탭의 첫 화면: 모양만 알려진 주문의 목록
  labs() {
    const N = t.lab, u = untried(), w = waiting()[0], set = LAB.filter(s => s.way).length;
    const box = s => btn('study', `${s.way ? rune(s) : sketch(s.path)}<span>${soft(s.title)}</span>`, { arg: s.id, cls: has(s.id) ? 'got' : s.way ? 'not' : 'raw', label: `${s.title}. ${has(s.id) ? t.school.got : s.way ? N.set : N.unset}` });
    return `<div><h2>${N.title}</h2><p>${N.about(LAB.length)}</p></div><dl class="tally"><dt>${N.decided}</dt><dd>${set} / ${LAB.length}</dd><dt>${N.tally}</dt><dd>${found()} / ${LAB.length}</dd></dl>
<div class="row">${u ? btn('study', N.next(u.title), { arg: u.id, cls: 'go' }) : ''}${w ? btn('learn', N.toEarn(w.title), { arg: w.id, cls: u ? '' : 'go' }) : ''}</div>
<div class="years">${LEVELS.map((L, i) => fold(`lab${i}`, `${N.levels[i]} <b>${L.filter(s => has(s.id)).length} / ${L.length}</b>`, `<div class="list">${L.map(box).join('')}</div>`, i === levelOf(u || S.study))).join('')}</div><p class="dim">${N.legend}</p>`;
  },
  // 연구실: 칠판의 모양을 보고 시작점과 방향을 정한다
  lab() {
    const N = t.lab, s = S.study, c = read(S.draft), r = c && route(s, S.draft), set = s.way, same = set === S.draft, names = spots(s).map((q, i) => N.spot(q, closed(s), i + 1)), spin = k => r.turns[k] > 0 ? 'cw' : 'ccw';
    const turns = !r || !r.turns.length ? '' : r.turns.map((_, k) => `<h3>${r.round ? N.round : N.loop(k, r.turns.length)}</h3>${seg('turn', `${k}`, ['cw', 'ccw'].map(d => [spin(k) === d ? `${k}` : `${k}:`, N[d]]))}`).join('');
    return `${top(t.back.lab, 'tab', 'lab')}<div><h2>${s.title}</h2>${lang === 'ko' ? `<p lang="en" class="dim">${s.name}</p>` : ''}<p>${s.effect}. <span class="dim">${N.shape}: ${s.steps[0]}</span></p></div>
<div class="card study">${banned(s) ? `<p class="dim">${t.school.dark}</p>` : ''}<h3>${N.start}</h3>${seg('begin', c ? c[0] : -1, names.map((n, i) => [i, n]))}${turns}${r ? `<h3>${N.way}</h3><ol>${N.steps(r).map(x => `<li>${x}</li>`).join('')}</ol>${set && !same && has(s.id) ? `<p class="warn">${N.again}</p>` : ''}<div class="row">${same ? btn('learn', has(s.id) ? N.train : N.earn, { arg: s.id, cls: 'go' }) : btn('decide', N.fix, { cls: 'go' })}${btn('speak', t.practice.hear, { arg: s.id })}</div>` : `<p class="dim">${N.how}</p>`}</div>`;
  },
  // 미션 탭의 첫 화면: 학년마다 미션 번호와 시험
  quests() {
    const N = t.mission, i = nextMission(-1), m = i >= 0 && MISSIONS[i], y = year(), todo = m && !S.solved[m.id];
    return `<div><h2>${N.title}</h2><p>${N.about}</p></div>${m ? btn('m', todo ? N.go(m.y, MISSIONS.filter(x => x.y === m.y).indexOf(m) + 1) : N.redo, { arg: i, cls: 'go' }) : `<p class="big">${t.school.why(y)}</p>${btn('todo', t.school.go, { cls: 'go' })}`}${seals()}`;
  },
  mission() {
    const m = mission(), N = t.mission, X = t.missions[m.id], ans = answers(m).map(id => byId[id]), a = ans[0], mates = MISSIONS.filter(x => x.y === m.y), last = S.fix && cleared(m.y) && !passed(m.y); if (!a) return VIEW.quests();
    return `${top(t.back.mission, 'tab', 'mission')}<div><p class="dim">${N.of(m.y, mates.indexOf(m) + 1, mates.length)}</p><h2>${X.title}</h2></div><p class="big">${X.ask}</p>
${S.fix ? `<div class="card done" role="status"><h3>${N.solved}</h3><p>${X.by?.[S.mem.spell] || X.done}</p><p>${stars(S.solved[m.id])} ${N.ans(ans.map(s => s.title))}</p>${last ? `<p>${t.exam.open(m.y)}</p>` : ''}</div><div class="row">${last ? btn('exam', t.exam.go(m.y), { arg: m.y, cls: 'go' }) : ''}${btn('mnext', N.next, last ? {} : { cls: 'go' })}${btn('m', N.again, { arg: S.m })}</div>`
    : `${S.mode === 'beg' ? choices('choose', S.opts, S.out, S.fixing && S.opts.find(x => fits(m, x))) : ready() ? `<p class="dim">${N[S.mode]}</p>` : prep()}${S.note ? `<p class="hint" role="status">${esc(S.note)}</p>` : ''}${S.hint ? `<div class="card"><p>${X.hint}</p>${S.hint > 1 ? `<p class="kr">${a.title}</p><p class="dim">${a.effect}.</p>` : ''}${S.hint > 2 ? ols(a) : ''}</div>` : ''}${S.hint < (S.mode === 'beg' ? 1 : 3) ? btn('hint', N.hints[S.hint]) : ''}`}`;
  },
  exam() {
    const X = S.x, E = t.exam, y = X.y, q = X.list[X.i], best = S.pass[y], beg = S.mode === 'beg';
    if (X.on === 'home') return `${top(t.back.mission, 'tab', 'mission')}<div><p class="dim">${t.theme[y]}</p><h2>${E.title(y)}</h2></div><p class="big">${E.about}</p><p>${E.mix(y)}${beg ? '' : ` ${E.once}`}</p>${y < 7 && !passed(y) ? `<p>${E.key(y + 1)}</p>` : ''}${btn('xstart', best === undefined ? E.start : E.again, { cls: 'go' })}<div class="card prize">${medal(y)}<div><h3>${E.has(y)}</h3><p>${best === undefined ? E.fresh : E.best(best)}</p></div></div><p class="dim">${E.mode(t.mode[S.mode].full)}</p>`;
    if (X.on === 'end') {
      const n = X.list.filter(q => q.ok).length;
      return `<div><h2>${X.won ? E.win(y) : E.lose}</h2><p class="big">${E.score(n)}</p><p>${X.won ? (YEARS.every(passed) ? E.all : E.got) : E.retry}</p></div><div class="row">${X.won ? (todo() ? btn('todo', t.school.up(year()), { cls: 'go' }) : btn('tab', E.back, { arg: 'mission', cls: 'go' })) : btn('xstart', E.again, { cls: 'go' })}${X.won && !todo() ? '' : btn('tab', E.back, { arg: 'mission' })}</div><h3>${E.list}</h3>${marks(X.list.map(q => [byId[q.id], q.ok]), 'learn', E.label)}<p class="dim">${E.learn}</p>`;
    }
    const a = byId[q.id], over = q.pick !== null, other = over && !q.ok && byId[q.pick];
    return `<div class="steps five" role="img" aria-label="${E.at(X.i + 1)}">${X.list.map((x, i) => `<i class="${x.pick !== null ? (x.ok ? 'ok' : 'no') : i === X.i ? 'now' : ''}"></i>`).join('')}</div><div class="ask"><p class="dim">${E.of(y, X.i + 1)}</p><p class="big">${t.tasks[q.id]}</p></div>
${beg ? choices('xpick', q.opts, over && !q.ok ? [q.pick] : [], over && q.opts.find(id => q.ans.includes(id))) : over ? '' : ready() ? `<p class="dim">${t.mission[S.mode]}</p>` : prep()}${S.note ? `<p class="hint" role="status">${esc(S.note)}</p>` : ''}
${over ? `<div class="card" role="status"><h3>${q.ok ? E.right : E.bad}</h3><p><b>${esc(a.title)}</b> <span lang="en">${esc(lang === 'ko' ? a.name : a.pron)}</span>. ${esc(a.effect)}.</p>${other ? `<p class="dim">${esc(E.cast(other.title))}</p>` : ''}${q.ok ? '' : ols(a)}</div>` : ''}<div class="row">${over ? `${btn('xnext', X.i + 1 < TEST ? E.next : E.end, { cls: 'go' })}${btn('speak', t.practice.hear, { arg: a.id })}` : ready() || beg ? btn('xskip', E.skip) : ''}${btn('xquit', S.sure === 'exam' ? E.sure : E.quit, { cls: 'plain' })}</div>`;
  },
  book() {
    const B = t.book, n = SPELLS.reduce((k, s) => k + (S.stars[s.id] || 0), 0), s = S.leaf && byId[S.leaf], more = ALL.filter(x => !PLAY.includes(x));
    return `${S.from ? top(t.nav.quiz, 'zret') : ''}${s ? `<div class="card now"><h3 lang="en">${s.name}</h3>${chant(s, true)}<p>${s.effect}.</p>${ols(s)}${can(s) ? '' : `<p class="need">${LOCK} ${t.school.key(s.year)}</p>`}<div class="row">${can(s) ? btn('train', B.train, { cls: 'go' }) : ''}${btn('speak', t.practice.hear)}</div></div>` : ''}<div><h2>${B.title}</h2></div><dl class="tally"><dt>${B.count}</dt><dd>${B.many(ALL.length)}</dd><dt>${t.school.spells}</dt><dd>${count()} / ${SPELLS.length}</dd><dt>${t.lab.tally}</dt><dd>${found()} / ${LAB.length}</dd><dt>${B.stars}</dt><dd>${n} / ${SPELLS.length * 3}</dd></dl>
<div class="find"><input type="search" id="find" placeholder="${B.find}" aria-label="${B.findLabel}" value="${esc(S.find)}" autocomplete="off" spellcheck="false"><select data-sel="cat" aria-label="${B.cat}"><option value="">${B.all}</option>${Object.entries(t.cats).map(([k, name]) => `<option value="${k}"${S.cat === k ? ' selected' : ''}>${name}</option>`).join('')}</select></div><p id="found" class="dim" role="status"></p><div id="hits"></div>
<div id="toc"><section><h2 class="sub">${B.can}</h2><div class="years">${list('pick')}</div></section>
<section><h2 class="sub">${B.more}</h2><p>${B.moreText}</p><div class="years">${Object.entries(t.cats).map(([k, name]) => { const L = more.filter(x => x.cat === k); return L.length ? fold(`c-${k}`, `${name}<b>${L.length}</b>`, `<div class="lores">${L.map(entry).join('')}</div>`, L.some(x => x.id === S.open)) : ''; }).join('')}</div>${B.names ? `<p class="dim">${B.names}</p>` : ''}</section></div>`;
  },
  setup() {
    const N = t.setup, k = inp(), cam = S.mode === 'cam' || S.mode === 'adv';
    return `<h2>${N.title}</h2><div class="card"><h3>${N.lang}</h3>${seg('lang', lang, Object.values(PACKS).map(p => [p.code, p.own, false, p.code]))}</div><div class="card">${levels('h3', t.mode.title)}</div>${!cam ? '' : `<div class="card"><h3>${N.track}</h3>${seg('input', k, [['sticker', N.sticker, !!S.busy], ['finger', N.finger, !!S.busy], ...(S.mode === 'adv' ? [['touch', N.touch, !!S.busy]] : [])])}<p>${N.about[k]}</p>${err()}
${k === 'touch' ? '' : `<div class="row">${S.cam ? btn('camoff', N.camOff) : btn('cam', S.busy ? t.prep.busy : t.prep.on, { cls: 'go', off: !!S.busy })}${S.cam && k === 'sticker' && !S.calib ? btn('recal', N.recal) : ''}</div>${S.cams.length > 1 && S.cam ? `<label>${N.cam} <select data-sel="cam">${S.cams.map((c, i) => `<option value="${esc(c.deviceId)}"${c.deviceId === S.camId ? ' selected' : ''}>${esc(c.label || N.camN(i + 1))}</option>`).join('')}</select></label>` : ''}`}</div>${S.calib ? prep() : ''}${k === 'touch' ? '' : `<div class="card"><h3>${N.view}</h3>${seg('look', S.look, [['first', N.first], ['mirror', N.mirror]])}<p>${S.look === 'first' ? N.firstText : N.mirrorText}</p></div>`}`}
${S.mode !== 'adv' ? '' : `<div class="card"><h3>${N.ear}</h3>${!Voice.supported ? `<p class="warn">${N.noEar}</p>` : `${S.voiceErr ? `<p class="warn">${t.ear[S.voiceErr]}</p>${btn('remic', N.remic)}` : `<p>${ready() ? `${N.speak} <b id="mic">${N.quiet}</b>` : N.later}</p>`}<p class="dim">${N.cloud}</p>`}</div>`}${soundCard()}
<div class="card"><h3>${N.log}</h3><p>${N.logText}</p>${S.logNote ? `<p class="hint" role="status">${esc(S.logNote)}</p>` : ''}<div class="row">${btn('save', N.save)}${btn('load', N.load)}${btn('wipe', S.sure === 'all' ? N.sure : N.wipe)}</div></div>
<div class="card"><h3>${t.title} <small>${t.sub}</small></h3><p class="by">${maker()}</p>${fan()}</div>`;
  },
};
const SPEAKER = m => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5v5h4l5.5 4.5v-14L7 9.5z" fill="currentColor"/>${m ? '<path d="M16 9l5.5 6M21.5 9L16 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>' : '<path d="M15.8 8.6a5 5 0 010 6.8M18.4 6a8.6 8.6 0 010 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>'}</svg>`;
// 위쪽 메뉴의 갈래. 갈래마다 첫 화면이 있고, 메뉴를 누르면 언제나 그 첫 화면부터 연다
export const FIRST = { practice: 'school', lab: 'labs', mission: 'quests' }, TAB = { school: 'practice', labs: 'lab', quests: 'mission', exam: 'mission' };
// 휴대폰에서 그림을 위에 붙여 두는 화면. 그림을 보면서 고르거나 그려야 하는 곳만 붙인다
const held = () => ['practice', 'lab', 'mission', 'exam', 'wand'].includes(S.view) || (S.view === 'quiz' && S.z.on === 'play') || (S.view === 'museum' && S.mu.on === 'item') || (S.view === 'setup' && (S.cam || S.calib));
// 휴대폰에서는 그림이 위에 붙어 있다. 화면이 바뀌면 제목이 가려지지 않게 맨 위로 올린다
const tall = matchMedia('(max-width:1100px) and (orientation:portrait)');          // style.css에서 그림과 종이를 위아래로 놓는 조건과 같다
export const narrow = () => tall.matches, toTop = () => { if (narrow()) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
// 다시 그려도 초점을 잃지 않는다
const refill = (box, html) => { const f = document.activeElement, q = box.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"]${f.dataset.arg !== undefined ? `[data-arg="${f.dataset.arg}"]` : ''}` : ''; box.innerHTML = glue(html); if (q) box.querySelector(q)?.focus({ preventScroll: true }); return !!q; };
// 화면이 바뀐 바로 뒤의 누름은 바뀌기 전의 화면을 보고 누른 것이다. 빠르게 이어서 누른 손가락이 새 화면의 단추까지 누르지 않도록, 바뀐 때를 적어 두고 잠깐 받지 않는다
// from: 한자리를 이어서 두드리기 시작한 때. 화면이 바뀌기 전부터 두드리던 것은 멈출 때까지 받지 않는다
let turned = -1e9, was = ''; export const hold = () => { turned = performance.now(); }, justTurned = from => from < turned || performance.now() - turned < 400;
let shown = '', popped = '';
export function draw() {
  refill(panel, VIEW[S.view]()); if (S.view === 'book') sift();
  const page = S.view + ({ quiz: () => S.z.on + S.z.i + (S.z.on === 'notes' ? S.z.tab : ''), exam: () => S.x.on + S.x.i, lab: () => S.study.id, museum: () => S.mu.on + S.mu.id + S.mu.sec, book: () => S.leaf, practice: () => S.spell.id + S.step, mission: () => S.m }[S.view]?.() ?? ''); if (page !== shown) { shown = page; panel.scrollTop = 0; toTop(); }
  const now = [page, S.modal, S.sure, S.rec, S.calib, S.fix, S.fixing, S.hint, S.news?.on, S.q?.id, S.q?.ok, !!S.res, S.view === 'quiz' && S.z.list[S.z.i]?.pick, S.view === 'exam' && S.x.list[S.x.i]?.pick, S.view === 'museum' && owned(S.mu.id), S.view === 'practice' && S.mode].join(); if (now !== was) { if (was) hold(); was = now; }          // 단추의 자리가 달라졌는지(처음 그릴 때는 달라진 것이 없다)
  const D = document.body.dataset; D.view = S.view; D.cam = S.cam || S.calib ? 'on' : ''; D.held = held() ? 'on' : ''; D.sub = S.view === 'quiz' ? S.z.on : S.view === 'museum' ? S.mu.on : '';
  D.pen = S.view === 'lab' || S.view === 'wand' || S.view === 'museum' && S.mu.on === 'room' || inp() === 'touch' && S.mode !== 'beg' && (S.view === 'mission' || task() || (S.view === 'practice' && S.step !== 'demo')) ? 'on' : '';      // 그리는 화면에서만 스크롤을 막는다
  D.q = S.view === 'quiz' && S.z.on === 'play' ? S.z.list[S.z.i].t : ''; $('#mode').textContent = t.mode[S.mode].full;
  const v = TAB[S.view] || S.view; document.querySelectorAll('nav button').forEach(b => b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); drawMute(); pop();
}
// 따로 띄우는 창. S.modal이 비면 닫힌다
function pop() {
  const m = S.modal; if (!m) { popped = ''; if (dlg.open) dlg.close(); return; }
  const kept = refill(sheet, MODAL[m]()); dlg.dataset.m = m; dlg.querySelector('.x').setAttribute('aria-label', t.close);
  if (!dlg.open) dlg.showModal(); if (popped !== m) { popped = m; dlg.scrollTop = sheet.scrollTop = 0; if (!kept) sheet.querySelector('h2')?.focus({ preventScroll: true }); }
}
export function drawMute() { const b = $('#mute'); b.innerHTML = SPEAKER(mix.mute); b.setAttribute('aria-pressed', mix.mute); b.setAttribute('aria-label', mix.mute ? t.unmute : t.mute); }
export const lit = z => { const n = panel.querySelectorAll('.kr.live span'); n.forEach((e, i) => e.classList.toggle('on', z > 0 && i < Math.ceil(z * n.length))); };
// 종이 밖에 늘 떠 있는 글: 위쪽 메뉴와 첫 화면
export function page() {
  $('#bar h1 button').textContent = t.title; $('nav').setAttribute('aria-label', t.nav.label); $('#mode').setAttribute('aria-label', `${t.mode.title}: ${t.mode[S.mode].full}`); document.querySelectorAll('nav button').forEach(b => { b.textContent = t.nav[b.dataset.view]; });
  $('#stage').setAttribute('aria-label', t.stage); $('#intro .sr').textContent = `${t.title}. ${t.sub}`; $('#intro .by').innerHTML = maker(); $('#intro .note').textContent = t.fan; came(); $('#intro .tongue').setAttribute('aria-label', t.intro.lang);
  $('#intro [data-act=open]').textContent = S.loaded ? t.intro.open : t.intro.wait; $('#intro [data-act=hush]').textContent = t.intro.hush;
  // 처음 들어온 사람에게는 언어부터 묻는다. 고른 뒤에는 작은 단추로 남아 언제든 바꿀 수 있다
  $('#intro').classList.toggle('first', !chosen()); document.querySelectorAll('#intro .tongue button').forEach(b => b.setAttribute('aria-pressed', b.dataset.arg === lang)); drawMute();
}
