// 옆 종이(패널)에 적히는 내용. 글은 모두 lang/*.js의 t에서 온다
import { SPELLS, LAB, PLAY, ALL, YEARS, byId, ofYear } from './spells.js';
import { MISSIONS } from './missions.js';
import { Voice } from './voice.js';
import { my, same, PARTS, PRESETS } from './wand.js';
import { mix } from './audio.js';
import { got as taped } from './record.js';
import { S, NEED, inp, ready, voiceOn, mission, has, count, left, full, year, todo, answers, open, undone, cleared, passed, task, fits, free, banned, found, waiting, untried } from './state.js';
import { LEVELS, levelOf, mine, spots, route, read, closed } from './lab.js';
import { all, ROUND, SOUNDS } from './bank.js';
import { TEST } from './exam.js';
import { t, lang, chosen, PACKS } from './lang.js';

const $ = q => document.querySelector(q), panel = $('#panel');
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor"/></svg>';
const ICON = { ok: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5L7.2 14L15 4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', no: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>', wait: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9H14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' };
const btn = (act, text, o = {}) => `<button data-act="${act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${o.on !== undefined ? ` aria-pressed="${o.on}"` : ''}${o.label ? ` aria-label="${o.label}"` : ''}${o.off ? ' disabled' : ''}${o.more || ''}>${text}</button>`;
// 찾기: 글자를 낱자로 풀어 견주면 ‘루모’를 치는 도중의 ‘룸’도 ‘루모스’를 찾는다
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' '), JONG = ' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ');
const flat = t => [...t.toLowerCase()].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] + JUNG[Math.floor(k % 588 / 28)] + JONG[k % 28] : /[\s.,’‘]/.test(c) ? '' : c; }).join('');
const key = s => esc(`${flat(s.title)}|${flat(s.name)}|${flat(s.effect)}`);
const stars = n => `<span class="stars" role="img" aria-label="${t.stars(n || 0)}">${[1, 2, 3].map(i => `<i${i <= (n || 0) ? ' class="on"' : ''}></i>`).join('')}</span>`;
const rune = s => { const p = s.pts[0]; return `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${s.path}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${p.x}" cy="${p.y}" r="8" class="dot0"/></svg>`; };
const sketch = d => `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 10"/></svg>`;          // 정확하지 않은 모양은 점선으로 그린다
// 연습할 수 있는 주문을 학년별로. 획득한 주문은 금빛, 아직인 주문은 흐리게 그린다
const cell = (s, act) => btn(act, `${rune(s)}<span>${s.title}</span>${stars(S.stars[s.id])}`, { arg: s.id, on: s === S.spell && !(act === 'pick' && S.open), cls: has(s.id) ? 'got' : 'not', label: `${s.title}. ${has(s.id) ? t.school.got : t.school.not}. ${t.stars(S.stars[s.id] || 0)}`, more: act === 'pick' ? ` data-cat="${s.cat}" data-find="${key(s)}"` : '' });
const tally = y => { const L = ofYear(y); return `${L.filter(s => has(s.id)).length} / ${L.length}`; };
const yearHead = y => `${t.year(y)} <small>${t.theme[y]}</small><b>${tally(y)}</b>`;
// 연구실에서 시작점과 방향을 정한 주문들. 하나도 없으면 나오지 않는다
const own = act => { const L = mine(); if (!L.length) return ''; const h = `${t.lab.own} <small>${t.lab.ownText}</small><b>${L.filter(s => has(s.id)).length} / ${L.length}</b>`, g = `<div class="list">${L.map(s => cell(s, act)).join('')}</div>`; return act === 'pick' ? `<h3 class="yh">${h}</h3>${g}` : `<details class="yr" data-y="lab"${S.fold.lab ?? free(S.spell) ? ' open' : ''}><summary>${h}</summary>${g}</details>`; };
const list = act => [...YEARS, 0].map(y => act === 'pick' ? `<h3 class="yh">${yearHead(y)}</h3><div class="list">${ofYear(y).map(s => cell(s, act)).join('')}</div>` : `<details class="yr" data-y="${y}"${S.fold[y] ?? y === S.spell.year ? ' open' : ''}><summary>${yearHead(y)}</summary><div class="list">${ofYear(y).map(s => cell(s, act)).join('')}</div></details>`).join('') + own(act);
const err = () => S.err ? `<p class="warn" role="alert">${esc(t.cam[S.err] || S.err)}</p>` : '';
const seg = (act, now, items) => `<div class="seg">${items.map(([k, t, off, l]) => btn(act, t, { arg: k, on: now === k, off, more: l ? ` lang="${l}"` : '' })).join('')}</div>`;
const wandPic = i => `<img data-wand="${i}" alt="" width="300" height="120">`;          // 그림은 app.js가 무대에서 그려 넣는다
const fan = () => `<p class="dim">${t.fan}</p>`;
const ols = s => `<ol>${(s.way ? t.lab.steps(route(s, s.way)) : s.steps).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;          // 직접 정한 주문은 고른 시작점과 방향으로 설명을 만든다

const modes = () => { const one = k => btn('mode', `<b>${t.mode[k].name}</b><span>${t.mode[k].text}</span>`, { arg: k, on: S.mode === k }); return `<div class="modes">${one('beg')}<div class="pair" role="group" aria-label="${t.mode.pair}"><h3>${t.mode.pair}</h3>${one('mid')}${one('cam')}</div>${one('adv')}</div>`; };
const choices = (act, opts, out, hit) => `<div class="choices">${opts.map(id => btn(act, byId[id].title, { arg: id, cls: hit === id ? 'hit' : out.includes(id) ? 'out' : '', off: !!hit || out.includes(id) })).join('')}</div>`;
// 외치는 소리: 한국어는 한글 이름을 글자마다, 영어는 발음을 마디마다 밝힌다
const beats = s => lang === 'ko' ? [...s.title] : s.pron.split(/(?<=[- ])/);
const chant = (s, live) => `<p class="kr${live ? ' live' : ''}" aria-label="${lang === 'ko' ? s.title : s.pron}">${beats(s).map(c => c === ' ' ? ' ' : `<span${live ? '' : ' class="on"'}>${c}</span>`).join('')}</p>`;

// 방금 주문을 획득했을 때, 그리고 한 학년을 마쳤을 때
function gained() {
  const n = S.news, y = n.y, up = year(), s = byId[n.id], M = MISSIONS.some(m => m.y === y);
  if (free(s)) { const use = MISSIONS.some(m => fits(m, s.id) && open(m)), w = waiting()[0]; return `<div class="card won" role="status"><h3>${t.school.card}</h3><p><b>${s.title}</b>${lang === 'ko' ? ` <span lang="en">${s.name}</span>` : ''}. ${t.school.slot}</p>${use ? `<p>${t.lab.useText}</p>` : ''}</div><div class="row">${use ? btn('use', t.lab.use, { arg: s.id, cls: 'go' }) : ''}${w ? btn('spell', t.school.next, { arg: w.id, cls: use ? '' : 'go' }) : ''}${untried() ? btn('go', t.lab.back, { arg: 'lab', cls: use || w ? '' : 'go' }) : ''}</div>`; }
  return `<div class="card won" role="status"><h3>${t.school.card}</h3><p><b>${s.title}</b>${lang === 'ko' ? ` <span lang="en">${s.name}</span>` : ''}. ${t.school.slot}</p>${y ? `<p>${up ? t.school.opened(y) : `${t.school.opened(y)} ${t.school.all}`}</p>` : ''}</div><div class="row">${y && M ? btn('enter', t.school.enter(y), { arg: y, cls: 'go' }) : ''}${todo() ? btn('todo', y ? t.school.up(up) : t.school.next, { cls: y && M ? '' : 'go' }) : ''}</div>`;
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
// 녹음하는 동안 나오는 줄. 막대는 app.js가 소리 크기에 맞춰 움직인다
const recLive = s => `<p><b>${t.rec.shout(s.title)}</b> ${t.rec.auto}</p><div class="level" role="presentation"><i id="level"></i></div>${btn('recstop', t.rec.stop, { cls: 'go' })}`;
function recCard(s) {
  const on = S.rec === s.id, own = taped(s.id), R = t.rec;
  return `<div class="card rec"><h3>${R.title}</h3>${on ? recLive(s) : `<p>${own ? (mix.who === 'me' ? R.mine : R.kept) : R.none}</p>${S.recNote ? `<p class="hint" role="status">${esc(S.recNote)}</p>` : ''}<div class="row">${own ? `${btn('recplay', R.play, { arg: s.id })}${btn('rec', R.again, { arg: s.id })}${mix.who === 'me' ? btn('who', R.wizard, { arg: 'w' }) : btn('who', R.me, { arg: 'me' })}` : btn('rec', R.go, { arg: s.id })}</div>`}</div>`;
}
const soundCard = () => {
  const N = t.sound, R = t.rec, bar = (k, name) => `<label class="vol"><span>${name}</span><input type="range" min="0" max="100" step="5" value="${Math.round(mix[k] * 100)}" data-vol="${k}" style="--v:${Math.round(mix[k] * 100)}%"></label>`, n = PLAY.filter(s => taped(s.id)).length;
  return `<div class="card"><h3>${N.title}</h3>${bar('music', N.music)}${bar('fx', N.fx)}${bar('voice', N.voice)}</div>
<div class="card"><h3>${N.who}</h3>${seg('who', mix.cast ? mix.who : 'off', ['w', 'm', 'me', 'off'].map(k => [k, N[k]]))}<p class="dim">${mix.cast ? `${N.ai} ` : ''}${mix.cast && mix.who === 'me' ? `${N.rest} ` : ''}${N.adv}</p><label><input type="checkbox" data-chk="castAdv"${mix.castAdv ? ' checked' : ''}${mix.cast ? '' : ' disabled'}>${N.advOn}</label></div>
<div class="card rec"><h3>${R.all}</h3>${S.rec ? recLive(byId[S.rec]) : `<p>${R.allText(n, PLAY.length)}</p>${S.recNote ? `<p class="hint" role="status">${esc(S.recNote)}</p>` : ''}<div class="recs">${PLAY.map(s => btn('rec', `${s.title}${taped(s.id) ? ICON.ok : ''}`, { arg: s.id, cls: taped(s.id) ? 'got' : '', label: `${s.title} ${taped(s.id) ? R.again : R.go}` })).join('')}</div>${n ? btn('recwipe', S.sure === 'rec' ? R.sure : R.wipe) : ''}`}</div>`;
};

// 주문책에만 있는 주문 한 줄. 펼치면 자세한 내용이 나온다
const from = s => esc(s.src < 0 ? t.wiki : t.src[s.src]);
const detail = s => { const B = t.book; return `${s.pron ? `<p><b>${s.guess ? B.guess : B.pron}</b> ${esc(s.pron)}</p>` : ''}<div class="ref">${s.path ? sketch(s.path) : ''}<div><b>${B.move}</b>${ols(s)}</div></div><p class="dim">${s.path ? B.half : B.none} ${B.from(from(s))}</p><div class="row">${btn('speak', t.practice.hear, { arg: s.id })}${LAB.includes(s) ? btn('study', t.lab.go, { arg: s.id }) : ''}</div>`; };
const entry = s => `<details class="lore" data-id="${s.id}" data-cat="${s.cat}" data-find="${key(s)}"${S.open === s.id ? ' open' : ''}><summary><b>${esc(s.title)}</b>${lang === 'ko' ? `<i lang="en">${esc(s.name)}</i>` : ''}<span>${esc(s.effect)}</span></summary><div class="body">${S.open === s.id ? detail(s) : ''}</div></details>`;
// 찾는 말과 갈래에 맞지 않는 주문을 감춘다. 글자를 치는 동안 화면을 다시 만들지 않아야 한글 입력이 끊기지 않는다
export function sift() {
  const w = flat(S.find.trim()), on = !!(w || S.cat); let n = 0;
  panel.querySelectorAll('[data-find]').forEach(e => { const ok = (!S.cat || e.dataset.cat === S.cat) && (!w || e.dataset.find.includes(w)); e.hidden = !ok; n += ok; });
  panel.querySelectorAll('.list').forEach(e => { const ok = !!e.querySelector('[data-find]:not([hidden])'); e.hidden = !ok; if (e.previousElementSibling?.tagName === 'H3') e.previousElementSibling.hidden = !ok; });
  panel.querySelectorAll('.group').forEach(e => { e.hidden = !e.querySelector('[data-find]:not([hidden])'); }); panel.querySelectorAll('section').forEach(e => { e.hidden = !e.querySelector('[data-find]:not([hidden])'); });
  const c = panel.querySelector('.now'); if (c) c.hidden = on; $('#found').textContent = on ? t.book.found(n) : ''; $('#found').hidden = !on;
}
export function unfold(id) { panel.querySelectorAll('.lore[open]').forEach(e => { if (e.dataset.id !== id) e.open = false; }); const e = panel.querySelector(`.lore[data-id="${id}"]`), b = e?.querySelector('.body'); if (b && !b.innerHTML) b.innerHTML = detail(byId[id]); return e; }

// 퀴즈 한 문제
function ask() {
  const Z = S.z, Q = t.quiz, q = Z.list[Z.i], a = byId[q.s], over = q.pick !== null, ok = q.pick === q.hit, mine = over && !ok && byId[q.opts[q.pick].s], move = ['order', 'move', 'shape'].includes(q.t);
  return `<div class="steps" role="img" aria-label="${Q.at(Z.i + 1)}">${Z.list.map((x, i) => `<i class="${x.pick !== null ? (x.pick === x.hit ? 'ok' : 'no') : i === Z.i ? 'now' : ''}"></i>`).join('')}</div>
<div class="ask"><p class="dim">${Q.no(Z.i + 1)} ${t.bank.type[q.t]}</p>${q.lead ? `<p class="big">${esc(q.lead)}</p>` : ''}${q.big ? `<p class="word"${q.t === 'read' ? ' lang="en"' : ''}>${esc(q.big)}</p>` : ''}<h2>${esc(q.ask)}</h2>${q.t === 'shape' ? `<p class="dim">${Q.dot}</p>` : ''}</div>
<div class="choices num${q.wide ? ' wide' : ''}${q.t === 'shape' ? ' runes' : ''}">${q.opts.map((o, i) => btn('zpick', o.rune ? rune(byId[o.rune]) : esc(o.text), { arg: i, cls: over ? (i === q.hit ? 'hit' : i === q.pick ? 'out' : 'rest') : '', off: over, label: o.rune ? esc(Q.pic(i + 1, byId[o.rune].steps.join(', '))) : '' })).join('')}</div>
${over ? `<div class="card" role="status"><h3>${ok ? Q.right : Q.bad}</h3><p><b>${esc(a.title)}</b> <span lang="en">${esc(lang === 'ko' ? a.name : a.pron)}</span></p><p>${esc(a.effect)}.</p>${q.t === 'kind' ? `<p>${t.book.cat}: ${t.cats[a.cat]}</p>` : ''}${move ? ols(a) : ''}${mine ? `<p class="dim">${esc(Q.mine(mine.title, mine.effect))}</p>` : ''}</div>` : ''}<div class="row">${over ? btn('znext', Z.i + 1 < ROUND ? Q.next : Q.end, { cls: 'go' }) : ''}${SOUNDS.includes(q.t) || over ? btn('zhear', SOUNDS.includes(q.t) ? Q.rehear : t.practice.hear) : ''}</div>`;
}
// 학년 메달. 아직 받지 못한 것은 그림자만 보인다
const medal = (y, own = passed(y)) => `<i class="medal${own ? '' : ' no'}" style="--i:${y - 1}" role="img" aria-label="${own ? t.exam.has(y) : t.exam.none(y)}"></i>`;
// 한 학년의 미션을 다 풀면 나오는 시험 단추
const sitting = y => cleared(y) ? btn('exam', `${medal(y)}<span>${passed(y) ? t.exam.done(y) : t.exam.go(y)}</span>`, { arg: y, cls: 'sit' }) : `<p class="dim">${full(y) ? t.exam.left(y, undone(y)) : t.school.locked(y, left(y).length)}</p>`;
// 시험에 나온 주문마다 한 줄. 누르면 연습으로 간다
const marks = (L, act, say) => `<div class="score">${L.map(([s, ok]) => btn(act, `${ICON[ok ? 'ok' : 'no']}<b>${esc(s.title)}</b><span>${esc(s.effect)}</span>`, { arg: s.id, cls: ok ? 'ok' : 'no', label: esc(say(ok, s.title, s.effect)) })).join('')}</div>`;
// 미션 번호. 학년마다 한 줄이고, 잠긴 학년은 몇 개가 모자란지만 알려 준다
const seals = () => [...YEARS, 'lab'].map(y => {
  const L = MISSIONS.map((m, i) => ({ m, i })).filter(x => x.m.y === y); if (!L.length) return '';
  return `<div class="yrow"><h3 class="yh">${y === 'lab' ? t.mission.lab : t.year(y)} <small>${y === 'lab' ? t.mission.labSub : t.theme[y]}</small></h3><div class="list seals">${L.map(({ m, i }, k) => open(m) ? btn('m', `<b${S.solved[m.id] ? ' class="seal"' : ''}>${k + 1}</b>${stars(S.solved[m.id])}`, { arg: i, on: i === S.m, label: esc(t.mission.label(y, k + 1, t.missions[m.id].title, S.solved[m.id])) }) : btn('m', LOCK, { off: true, cls: 'lock', label: t.mission.lock })).join('')}</div>${y === 'lab' ? L.every(x => open(x.m)) ? '' : `<p class="dim">${t.mission.labHow}</p>` : sitting(y)}</div>`;
}).join('');

const VIEW = {
  intro: () => '',
  home() {
    const y = year(), H = t.home;
    return `<h2>${H.ask}</h2>${modes()}<div class="row">${btn('todo', H.start, { cls: 'go' })}${btn('go', H.mission, { arg: 'mission' })}</div>
<div class="card"><h3>${y ? `${H.now}: ${t.year(y)}` : t.school.all}</h3>${y ? `<p class="dim">${t.theme[y]}</p><div class="list six">${ofYear(y).map(s => cell(s, 'learn')).join('')}</div>` : ''}<dl class="tally"><dt>${t.school.spells}</dt><dd>${count()} / ${SPELLS.length}</dd><dt>${t.lab.tally}</dt><dd>${found()} / ${LAB.length}</dd><dt>${t.school.missions}</dt><dd>${MISSIONS.filter(m => S.solved[m.id]).length} / ${MISSIONS.length}</dd><dt>${t.exam.medals}</dt><dd>${YEARS.filter(passed).length} / ${YEARS.length}</dd></dl><div class="medals">${YEARS.map(y => medal(y)).join('')}</div></div>
<div class="card mywand">${wandPic('my')}${btn('go', H.wand, { arg: 'wand' })}</div>${fan()}`;
  },
  wand() {
    const N = t.wand, dot = (k, v) => k === 'glow' ? `rgb(${v[0]})` : k === 'sleeve' ? v[0] : v[1];
    return `<div><h2>${N.title}</h2><p>${N.text}</p></div><div class="wands">${PRESETS.map((p, i) => btn('preset', `${wandPic(i)}${N.presets[i]}`, { arg: i, on: same(p) })).join('')}</div><div class="row">${btn('trywand', N.swing, { cls: 'go' })}${btn('luck', N.luck)}</div>
${Object.entries(PARTS).map(([k, p]) => `<div class="part"><h3>${N.parts[k][0]}</h3><div class="row">${Object.entries(p).map(([id, v]) => btn('part', `${v.length ? `<span class="dot" style="background:${dot(k, v)}"></span>` : ''}${N.parts[k][1][id]}`, { arg: `${k}:${id}`, on: my[k] === id })).join('')}</div></div>`).join('')}`;
  },
  guess() {          // 초급의 문제 풀기
    const q = S.q, s = byId[q.id], P = t.practice, won = q.ok && S.news?.on;
    return `${seg('step', 'quiz', [['demo', P.see], ['quiz', P.ask]])}<h2>${q.type === 'move' ? P.qMove : q.type === 'fx' ? P.qFx : esc(s.ask)}</h2>${choices('answer', q.opts, q.out, q.ok && q.id)}
${q.note ? `<p class="hint" role="status">${esc(q.note)}</p>` : ''}${q.ok ? `<div class="card" role="status"><h3>${P.right}</h3><p>${s.title}. ${s.effect}.</p>${has(s.id) ? '' : `${pips(s)}${q.out.length ? `<p class="dim">${P.late}</p>` : ''}`}</div>${won ? gained() : btn('next', P.nextQ, { cls: 'go' })}` : q.type === 'fx' ? btn('replay', P.replay) : ''}<p class="dim">${q.y === null ? `${t.lab.tally} ${found()} / ${LAB.length}` : `${t.year(q.y)} ${t.school.spells} ${tally(q.y)}`}</p>`;
  },
  practice() {
    if (S.mode === 'beg' && S.step === 'quiz' && S.q) return VIEW.guess();
    const P = t.practice, beg = S.mode === 'beg', s = S.spell, r = S.res, demoing = S.step === 'demo', star = S.stars[s.id] || 0, won = r?.ok && S.news?.on;
    const next = S.step === 'trace' ? P.nowSolo : star >= 3 ? P.perfect : S.mode === 'mid' ? P.try2 : S.mode === 'cam' ? P.tryAdv : P.aim;
    return `<div><h2>${s.name}</h2>${chant(s, demoing)}<p>${s.effect}. ${stars(star)}</p></div>
${seg('step', S.step, beg ? [['demo', P.see], ['quiz', P.ask]] : [['demo', P.demo], ['trace', P.trace], ['solo', P.solo]])}
${demoing ? `${ols(s)}${need(s)}${beg ? btn('step', P.ask, { arg: 'quiz', cls: 'go' }) : btn('step', S.mode === 'mid' ? P.trace : P.swing, { arg: 'trace', cls: 'go' })}` : !ready() ? prep() : `${checks()}${won ? gained() : r?.ok ? `<p class="big">${r.up ? P.star : P.fired} ${next}</p><div class="row">${S.step === 'trace' ? btn('step', P.solo, { arg: 'solo', cls: 'go' }) : btn('after', P.next, { cls: 'go' })}${S.mode === 'mid' && S.step === 'solo' && star < 3 ? btn('mode', P.to2, { arg: 'cam' }) : ''}</div>` : need(s)}${r && r.shape && r.dir && r.voice === false && r.said ? btn('alias', esc(P.learn(r.said))) : ''}`}
<div class="row">${btn('speak', P.hear)}${S.stars[s.id] ? btn('show', P.again) : ''}</div>
${banned(s) ? `<p class="dim">${t.school.dark}</p>` : ''}${free(s) ? `<p class="dim">${t.lab.yours}</p>${btn('study', t.lab.change, { arg: s.id })}` : ''}${S.mode === 'adv' && !demoing && !voiceOn() ? `<p class="warn">${t.ear[S.voiceErr] || P.noEar} ${P.moveOnly}</p>` : ''}${recCard(s)}<div class="years">${list('spell')}</div><p class="dim">${free(s) ? t.lab.src(from(s)) : P.src(from(s))}</p>`;
  },
  // 연구실: 칠판의 모양을 보고 시작점과 방향을 정한다
  lab() {
    const N = t.lab, s = S.study, c = read(S.draft), r = c && route(s, S.draft), set = s.way, same = set === S.draft, names = spots(s).map((q, i) => N.spot(q, closed(s), i + 1)), spin = k => r.turns[k] > 0 ? 'cw' : 'ccw';
    const turns = !r || !r.turns.length ? '' : r.turns.map((_, k) => `<h3>${r.round ? N.round : N.loop(k, r.turns.length)}</h3>${seg('turn', `${k}`, ['cw', 'ccw'].map(d => [spin(k) === d ? `${k}` : `${k}:`, N[d]]))}`).join('');
    const box = s => btn('study', `${s.way ? rune(s) : sketch(s.path)}<span>${s.title}</span>`, { arg: s.id, on: s === S.study, cls: has(s.id) ? 'got' : s.way ? 'not' : 'raw', label: `${s.title}. ${has(s.id) ? t.school.got : s.way ? N.set : N.unset}` });
    return `<div><h2>${N.title}</h2><p>${N.about(LAB.length)}</p></div>
<div class="card study"><h3>${s.title}${lang === 'ko' ? ` <small lang="en">${s.name}</small>` : ''}</h3><p>${s.effect}. <span class="dim">${N.shape}: ${s.steps[0]}</span></p>${banned(s) ? `<p class="dim">${t.school.dark}</p>` : ''}
<h3>${N.start}</h3>${seg('begin', c ? c[0] : -1, names.map((n, i) => [i, n]))}${turns}${r ? `<h3>${N.way}</h3><ol>${N.steps(r).map(x => `<li>${x}</li>`).join('')}</ol>${set && !same && has(s.id) ? `<p class="warn">${N.again}</p>` : ''}<div class="row">${same ? btn('learn', has(s.id) ? N.train : N.earn, { arg: s.id, cls: 'go' }) : btn('decide', N.fix, { cls: 'go' })}${btn('speak', t.practice.hear, { arg: s.id })}</div>` : `<p class="dim">${N.how}</p>`}</div>
<div class="years">${LEVELS.map((L, i) => `<details class="yr" data-y="lab${i}"${S.fold['lab' + i] ?? i === levelOf(s) ? ' open' : ''}><summary>${N.levels[i]} <b>${L.filter(s => has(s.id)).length} / ${L.length}</b></summary><div class="list">${L.map(box).join('')}</div></details>`).join('')}</div><p class="dim">${N.legend}</p>`;
  },
  mission() {
    const m = mission(), N = t.mission;
    if (!open(m)) { const y = year(); return `<div><h2>${t.school.none}</h2></div><p class="big">${t.school.why(y)}</p><h3>${t.school.left}</h3><div class="list">${left(y).map(s => cell(s, 'learn')).join('')}</div>${btn('todo', t.school.go, { cls: 'go' })}${seals()}`; }
    const X = t.missions[m.id], ans = answers(m).map(id => byId[id]), a = ans[0], mates = MISSIONS.filter(x => x.y === m.y), last = S.fix && cleared(m.y) && !passed(m.y);
    return `<div><p class="dim">${N.of(m.y, mates.indexOf(m) + 1, mates.length)}</p><h2>${X.title}</h2></div><p class="big">${X.ask}</p>
${S.fix ? `<div class="card done" role="status"><h3>${N.solved}</h3><p>${X.by?.[S.mem.spell] || X.done}</p><p>${stars(S.solved[m.id])} ${N.ans(ans.map(s => s.title))}</p>${last ? `<p>${t.exam.open(m.y)}</p>` : ''}</div><div class="row">${last ? btn('exam', t.exam.go(m.y), { arg: m.y, cls: 'go' }) : ''}${btn('mnext', N.next, last ? {} : { cls: 'go' })}${btn('m', N.again, { arg: S.m })}</div>`
    : `${S.mode === 'beg' ? choices('choose', S.opts, S.out, S.fixing && S.opts.find(x => fits(m, x))) : ready() ? `<p class="dim">${N[S.mode]}</p>` : prep()}${S.note ? `<p class="hint" role="status">${esc(S.note)}</p>` : ''}${S.hint ? `<div class="card"><p>${X.hint}</p>${S.hint > 1 ? `<p class="kr">${a.title}</p><p class="dim">${a.effect}.</p>` : ''}${S.hint > 2 ? ols(a) : ''}</div>` : ''}${S.hint < (S.mode === 'beg' ? 1 : 3) ? btn('hint', N.hints[S.hint]) : ''}`}
${seals()}`;
  },
  exam() {
    const X = S.x, E = t.exam, y = X.y, q = X.list[X.i], best = S.pass[y], beg = S.mode === 'beg';
    if (X.on === 'home') return `<div><p class="dim">${t.theme[y]}</p><h2>${E.title(y)}</h2></div><p class="big">${E.about}</p><p>${E.mix(y)}${beg ? '' : ` ${E.once}`}</p><div class="row">${btn('xstart', best === undefined ? E.start : E.again, { cls: 'go' })}${btn('go', E.back, { arg: 'mission' })}</div><div class="card prize">${medal(y)}<div><h3>${E.has(y)}</h3><p>${best === undefined ? E.fresh : E.best(best)}</p></div></div><p class="dim">${E.mode(t.mode[S.mode].full)}</p>`;
    if (X.on === 'end') {
      const n = X.list.filter(q => q.ok).length;
      return `<div><h2>${X.won ? E.win(y) : E.lose}</h2><p class="big">${E.score(n)}</p><p>${X.won ? (YEARS.every(passed) ? E.all : E.got) : E.retry}</p></div><div class="row">${X.won ? (todo() ? btn('todo', t.school.up(year()), { cls: 'go' }) : btn('go', E.back, { arg: 'mission', cls: 'go' })) : btn('xstart', E.again, { cls: 'go' })}${X.won && !todo() ? '' : btn('go', E.back, { arg: 'mission' })}</div><h3>${E.list}</h3>${marks(X.list.map(q => [byId[q.id], q.ok]), 'learn', E.label)}<p class="dim">${E.learn}</p>`;
    }
    const a = byId[q.id], over = q.pick !== null, other = over && !q.ok && byId[q.pick];
    return `<div class="steps five" role="img" aria-label="${E.at(X.i + 1)}">${X.list.map((x, i) => `<i class="${x.pick !== null ? (x.ok ? 'ok' : 'no') : i === X.i ? 'now' : ''}"></i>`).join('')}</div><div class="ask"><p class="dim">${E.of(y, X.i + 1)}</p><p class="big">${t.tasks[q.id]}</p></div>
${beg ? choices('xpick', q.opts, over && !q.ok ? [q.pick] : [], over && q.opts.find(id => q.ans.includes(id))) : over ? '' : ready() ? `<p class="dim">${t.mission[S.mode]}</p>` : prep()}${S.note ? `<p class="hint" role="status">${esc(S.note)}</p>` : ''}
${over ? `<div class="card" role="status"><h3>${q.ok ? E.right : E.bad}</h3><p><b>${esc(a.title)}</b> <span lang="en">${esc(lang === 'ko' ? a.name : a.pron)}</span>. ${esc(a.effect)}.</p>${other ? `<p class="dim">${esc(E.cast(other.title))}</p>` : ''}${q.ok ? '' : ols(a)}</div><div class="row">${btn('xnext', X.i + 1 < TEST ? E.next : E.end, { cls: 'go' })}${btn('speak', t.practice.hear, { arg: a.id })}</div>` : ready() || beg ? `<div class="row">${btn('xskip', E.skip)}</div>` : ''}`;
  },
  quiz() {
    const Z = S.z, Q = t.quiz, bank = all(), seen = S.log.seen, wrong = bank.filter(e => seen[e.id] === 0).length, num = n => n.toLocaleString(lang); if (Z.on === 'play') return ask();
    const again = wrong ? btn('zstart', Q.wrong, { arg: 'wrong' }) : '';
    if (Z.on === 'end') {
      const n = Z.list.filter(q => q.pick === q.hit).length;
      return `<div><h2>${Q.result(n)}</h2><p>${Q.say(n)}${Z.top ? ` ${Q.top}` : ''}</p></div><div class="row">${btn('zstart', Q.again, { cls: 'go' })}${again}</div>
<h3>${Q.list}</h3>${marks(Z.list.map(q => [byId[q.s], q.pick === q.hit]), 'peek', Q.label)}<p class="dim">${Q.peek}</p>`;
    }
    const done = bank.filter(e => seen[e.id] !== undefined).length;
    return `<div><h2>${Q.title}</h2><p class="big">${Q.about(ALL.length, num(bank.length))}</p></div>
<div class="row">${btn('zstart', Q.start, { cls: 'go' })}${again}</div>
<div class="card"><h3>${Q.sofar}</h3><div class="level still" role="img" aria-label="${Q.done} ${done}"><i style="transform:scaleX(${done / bank.length})"></i></div><dl class="tally"><dt>${Q.done}</dt><dd>${num(done)} / ${num(bank.length)}</dd><dt>${Q.redo}</dt><dd>${wrong}</dd><dt>${Q.best}</dt><dd>${S.log.rounds ? `${S.log.best} / ${ROUND}` : Q.none}</dd></dl></div>
<p class="dim">${Q.order}${matchMedia('(hover:hover)').matches ? ` ${Q.keys}` : ''}</p>`;
  },
  book() {
    const B = t.book, n = SPELLS.reduce((k, s) => k + (S.stars[s.id] || 0), 0), s = S.spell, more = ALL.filter(x => !PLAY.includes(x));
    return `<div><h2>${B.title}</h2><p>${B.about(ALL.length, count(), SPELLS.length, n)} ${B.lab(found(), LAB.length)}</p></div>
<div class="find"><input type="search" id="find" placeholder="${B.find}" aria-label="${B.findLabel}" value="${esc(S.find)}" autocomplete="off" spellcheck="false"><select data-sel="cat" aria-label="${B.cat}"><option value="">${B.all}</option>${Object.entries(t.cats).map(([k, name]) => `<option value="${k}"${S.cat === k ? ' selected' : ''}>${name}</option>`).join('')}</select></div><p id="found" class="dim" role="status"></p>
${S.open ? '' : `<div class="card now"><h3>${s.name}</h3>${chant(s, true)}<p>${s.effect}.</p>${ols(s)}<div class="row">${btn('train', B.train, { cls: 'go' })}${btn('speak', t.practice.hear)}</div></div>`}
<section><h2 class="sub">${B.can}</h2>${list('pick')}</section>
<section><h2 class="sub">${B.more}</h2><p>${B.moreText}</p>${Object.entries(t.cats).map(([k, name]) => { const L = more.filter(x => x.cat === k); return L.length ? `<div class="group"><h3>${name} <small>${L.length}</small></h3>${L.map(entry).join('')}</div>` : ''; }).join('')}${B.names ? `<p class="dim">${B.names}</p>` : ''}</section>`;
  },
  setup() {
    const N = t.setup, k = inp(), cam = S.mode === 'cam' || S.mode === 'adv';
    return `<h2>${N.title}</h2><div class="card"><h3>${N.lang}</h3>${seg('lang', lang, Object.values(PACKS).map(p => [p.code, p.own, false, p.code]))}</div>${modes()}${soundCard()}${!cam ? '' : `<div class="card"><h3>${N.track}</h3>${seg('input', k, [['sticker', N.sticker, !!S.busy], ['finger', N.finger, !!S.busy], ...(S.mode === 'adv' ? [['touch', N.touch, !!S.busy]] : [])])}<p>${N.about[k]}</p>${err()}
${k === 'touch' ? '' : `<div class="row">${S.cam ? btn('camoff', N.camOff) : btn('cam', S.busy ? t.prep.busy : t.prep.on, { cls: 'go', off: !!S.busy })}${S.cam && k === 'sticker' && !S.calib ? btn('recal', N.recal) : ''}</div>${S.cams.length > 1 && S.cam ? `<label>${N.cam} <select data-sel="cam">${S.cams.map((c, i) => `<option value="${esc(c.deviceId)}"${c.deviceId === S.camId ? ' selected' : ''}>${esc(c.label || N.camN(i + 1))}</option>`).join('')}</select></label>` : ''}`}</div>${S.calib ? prep() : ''}${k === 'touch' ? '' : `<div class="card"><h3>${N.view}</h3>${seg('look', S.look, [['first', N.first], ['mirror', N.mirror]])}<p>${S.look === 'first' ? N.firstText : N.mirrorText}</p></div>`}`}
${S.mode !== 'adv' ? '' : `<div class="card"><h3>${N.ear}</h3>${!Voice.supported ? `<p class="warn">${N.noEar}</p>` : `${S.voiceErr ? `<p class="warn">${t.ear[S.voiceErr]}</p>${btn('remic', N.remic)}` : `<p>${ready() ? `${N.speak} <b id="mic">${N.quiet}</b>` : N.later}</p>`}<p class="dim">${N.cloud}</p>`}</div>`}
<div class="card"><h3>${N.log}</h3><p>${N.logText}</p>${S.logNote ? `<p class="hint" role="status">${esc(S.logNote)}</p>` : ''}<div class="row">${btn('save', N.save)}${btn('load', N.load)}${btn('wipe', S.sure === 'all' ? N.sure : N.wipe)}</div></div>${fan()}`;
  },
};
const SPEAKER = m => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5v5h4l5.5 4.5v-14L7 9.5z" fill="currentColor"/>${m ? '<path d="M16 9l5.5 6M21.5 9L16 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>' : '<path d="M15.8 8.6a5 5 0 010 6.8M18.4 6a8.6 8.6 0 010 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>'}</svg>`;
let shown = '';
// 휴대폰에서는 그림이 위에 붙어 있다. 화면이 바뀌면 제목이 가려지지 않게 맨 위로 올린다
const tall = matchMedia('(max-width:820px),(max-width:1100px) and (orientation:portrait)');          // style.css에서 위아래로 놓는 조건과 같다
export const narrow = () => tall.matches && innerHeight > 500, toTop = () => { if (narrow()) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
export function draw() {
  const f = document.activeElement, key = panel.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"]${f.dataset.arg !== undefined ? `[data-arg="${f.dataset.arg}"]` : ''}` : '';
  panel.innerHTML = VIEW[S.view](); if (S.view === 'book') sift(); const page = S.view + (S.view === 'quiz' ? S.z.on + S.z.i : S.view === 'exam' ? S.x.on + S.x.i : S.view === 'lab' ? S.study.id : S.spell.id + S.m + S.step); if (page !== shown) { shown = page; panel.scrollTop = 0; toTop(); }
  if (key) panel.querySelector(key)?.focus({ preventScroll: true });
  document.body.dataset.view = S.view; document.body.dataset.pen = S.view === 'lab' || inp() === 'touch' && S.mode !== 'beg' && (S.view === 'mission' || task() || (S.view === 'practice' && S.step !== 'demo')) ? 'on' : '';      // 그리는 화면에서만 스크롤을 막는다
  document.body.dataset.q = S.view === 'quiz' && S.z.on === 'play' ? S.z.list[S.z.i].t : ''; $('#mode').textContent = t.mode[S.mode].full;
  document.querySelectorAll('nav button').forEach(b => b.dataset.view === (S.view === 'exam' ? 'mission' : S.view) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); drawMute();
}
export function drawMute() { const b = $('#mute'); b.innerHTML = SPEAKER(mix.mute); b.setAttribute('aria-pressed', mix.mute); b.setAttribute('aria-label', mix.mute ? t.unmute : t.mute); }
export const lit = z => { const n = panel.querySelectorAll('.kr.live span'); n.forEach((e, i) => e.classList.toggle('on', z > 0 && i < Math.ceil(z * n.length))); };
// 종이 밖에 늘 떠 있는 글: 위쪽 메뉴와 첫 화면
export function page() {
  $('#bar h1 button').textContent = t.title; $('nav').setAttribute('aria-label', t.nav.label); document.querySelectorAll('nav button').forEach(b => { b.textContent = t.nav[b.dataset.view]; });
  $('#stage').setAttribute('aria-label', t.stage); $('#intro .sr').textContent = t.title; $('#intro .note').textContent = t.fan; $('#intro .tongue').setAttribute('aria-label', t.intro.lang);
  $('#intro [data-act=open]').textContent = S.loaded ? t.intro.open : t.intro.wait; $('#intro [data-act=hush]').textContent = t.intro.hush;
  // 처음 들어온 사람에게는 언어부터 묻는다. 고른 뒤에는 작은 단추로 남아 언제든 바꿀 수 있다
  $('#intro').classList.toggle('first', !chosen()); document.querySelectorAll('#intro .tongue button').forEach(b => b.setAttribute('aria-pressed', b.dataset.arg === lang)); drawMute();
}
