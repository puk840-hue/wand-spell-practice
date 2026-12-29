// 옆 종이(패널)에 적히는 내용
import { SPELLS, LEVELS, byId } from './spells.js';
import { MISSIONS } from './missions.js';
import { Voice } from './voice.js';
import { my, same, PARTS, PRESETS } from './wand.js';
import { mix } from './audio.js';
import { have } from './record.js';
import { S, MODE, inp, ready, voiceOn, mission } from './state.js';
import { ALL, LORE, CATS, find } from './lore.js';
import { all, TYPE, ROUND, VOICED, tail } from './bank.js';

const $ = q => document.querySelector(q), panel = $('#panel');
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = { ok: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5L7.2 14L15 4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', no: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>', wait: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9H14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' };
const btn = (act, text, o = {}) => `<button data-act="${act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${o.on !== undefined ? ` aria-pressed="${o.on}"` : ''}${o.label ? ` aria-label="${o.label}"` : ''}${o.off ? ' disabled' : ''}${o.more || ''}>${text}</button>`;
// 찾기: 글자를 낱자로 풀어 견주면 ‘루모’를 치는 도중의 ‘룸’도 ‘루모스’를 찾는다
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' '), JONG = ' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ');
const flat = t => [...t.toLowerCase()].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] + JUNG[Math.floor(k % 588 / 28)] + JONG[k % 28] : /[\s.,’‘]/.test(c) ? '' : c; }).join('');
const key = s => esc(`${flat(s.kr)}|${flat(s.name)}|${flat(s.effect)}`);
const stars = n => `<span class="stars" role="img" aria-label="별 ${n || 0}개">${[1, 2, 3].map(i => `<i${i <= (n || 0) ? ' class="on"' : ''}></i>`).join('')}</span>`;
const rune = s => { const p = s.pts[0]; return `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${s.path}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${p.x}" cy="${p.y}" r="8" class="dot0"/></svg>`; };
const sketch = d => `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 10"/></svg>`;          // 정확하지 않은 모양은 점선으로 그린다
const list = act => Object.entries(LEVELS).map(([l, n]) => `<h3 class="dim">${l}단계 ${n}</h3><div class="list">${SPELLS.filter(s => s.level == l).map(s => btn(act, `${rune(s)}${s.kr}${stars(S.stars[s.id])}`, { arg: s.id, on: s === S.spell && !(act === 'pick' && S.open), more: act === 'pick' ? ` data-cat="${s.cat}" data-find="${key(s)}"` : '' })).join('')}</div>`).join('');
const err = () => S.err ? `<p class="warn" role="alert">${esc(S.err)}</p>` : '';
const seg = (act, now, items) => `<div class="seg">${items.map(([k, t, off]) => btn(act, t, { arg: k, on: now === k, off })).join('')}</div>`;
const wandPic = i => `<img data-wand="${i}" alt="" width="300" height="120">`;          // 그림은 app.js가 무대에서 그려 넣는다
const FAN = '<p class="dim">팬이 만든 비공식 앱입니다. 원작의 권리는 각 권리자에게 있으며, 권리자와 제휴하거나 후원받지 않았습니다.</p>';

const modes = () => { const one = (k, t) => btn('mode', `<b>${t}</b><span>${MODE[k].text}</span>`, { arg: k, on: S.mode === k }); return `<div class="modes">${one('beg', '초급')}<div class="pair" role="group" aria-label="중급"><h3>중급</h3>${one('mid', '1단계')}${one('cam', '2단계')}</div>${one('adv', '고급')}</div>`; };
const choices = (act, opts, out, hit) => `<div class="choices">${opts.map(id => btn(act, byId[id].kr, { arg: id, cls: hit === id ? 'hit' : out.includes(id) ? 'out' : '', off: !!hit || out.includes(id) })).join('')}</div>`;
const chant = (s, live) => `<p class="kr${live ? ' live' : ''}" aria-label="${s.kr}">${[...s.kr].map(c => c === ' ' ? ' ' : `<span${live ? '' : ' class="on"'}>${c}</span>`).join('')}</p>`;

function prep() {
  if (S.calib) return `<div class="card"><h3>스티커 색 등록</h3><p>화면에 비친 스티커를 눌러 주세요. 평소 서서 연습할 자리에서 하면 더 잘 맞습니다.</p>${S.picked ? `<p><span class="swatch" style="background:hsl(${S.picked.h.toFixed()} ${(S.picked.s * 100).toFixed()}% ${(S.picked.v * (1 - S.picked.s / 2) * 100).toFixed()}%)"></span>${S.picked.warn ? `<span class="warn">${S.picked.warn}</span>` : '선명하게 잡혔습니다.'}</p><p class="dim">다른 곳에 동그라미가 뜨면 스티커를 다시 누르세요.</p>${btn('color', '이 색으로 정하기', { cls: 'go' })}` : ''}</div>`;
  return `<div class="card"><h3>먼저 카메라를 켜 주세요</h3><p>${inp() === 'finger' ? '검지를 펴서 카메라에 보여 주세요. 화면 속 지팡이가 손끝을 따라갑니다.' : '지팡이 끝에 형광 초록이나 분홍 스티커를 감아 붙이고 카메라를 켜세요. 화면 속 지팡이가 그 끝을 따라갑니다.'}</p>${err()}<div class="row">${btn('cam', S.busy ? '준비 중' : '카메라 켜기', { cls: 'go', off: !!S.busy })}${S.mode === 'adv' ? btn('input', '화면에 직접 그리기', { arg: 'touch' }) : btn('mode', '카메라 없이 1단계로', { arg: 'mid' })}</div><p class="dim">영상은 이 기기 안에서만 처리합니다.${S.mode === 'adv' ? ' 주문 소리는 브라우저의 음성 인식 서비스로 보내질 수 있습니다.' : ''}</p></div>`;
}
function checks() {
  const r = S.res, row = (v, t, d) => `<li class="${v === true ? 'ok' : v === false ? 'no' : 'wait'}">${ICON[v === true ? 'ok' : v === false ? 'no' : 'wait']}<b>${t}</b><span>${d}</span></li>`;
  return `<ul class="checks" aria-live="polite">${row(r?.shape, '모양', r ? (r.shape ? `정확도 ${r.score}점` : esc(r.why)) : '아직')}${row(r ? r.dir : null, '순서·방향', r ? (r.dir ? '맞았어요' : r.dir === false ? esc(r.why) : '모양이 맞으면 확인해요') : '아직')}${S.mode !== 'adv' ? '' : row(r ? r.voice : null, '주문', !voiceOn() ? '확인하지 않음' : r ? (r.voice ? '맞았어요' : r.shape && r.dir ? esc(r.why) + (r.said ? ` 들린 말: “${esc(r.said)}”` : '') : r.said ? `들린 말: “${esc(r.said)}”` : '들리지 않았어요') : '아직')}</ul>`;
}
const RECERR = { NotAllowedError: '마이크 사용이 막혀 있습니다. 주소창의 마이크 표시를 눌러 허용해 주세요.', NotFoundError: '연결된 마이크를 찾지 못했습니다.', NotReadableError: '다른 프로그램이 마이크를 쓰고 있습니다. 그 프로그램을 닫고 다시 해 주세요.', Silent: '소리가 들리지 않았습니다. 마이크에 더 가까이서 외쳐 주세요.', Insecure: '녹음은 https 주소나 localhost에서만 할 수 있습니다.', NoRecorder: '이 브라우저는 녹음을 지원하지 않습니다.' };
export const recErr = e => RECERR[e?.name] || '녹음하지 못했습니다. 다시 해 주세요.';
// 녹음하는 동안 나오는 줄. 막대는 app.js가 소리 크기에 맞춰 움직인다
const recLive = s => `<p><b>지금 “${s.kr}”${tail(s.kr, ['을', '를'])} 외치세요.</b> 말이 끝나면 저절로 멈춥니다.</p><div class="level" role="presentation"><i id="level"></i></div>${btn('recstop', '녹음 끝내기', { cls: 'go' })}`;
function recCard(s) {
  const on = S.rec === s.id, got = have.has(s.id);
  return `<div class="card rec"><h3>내 목소리로 시전하기</h3>${on ? recLive(s) : `<p>${got ? (mix.who === 'me' ? '이 주문을 시전하면 녹음한 내 목소리가 나갑니다.' : '녹음해 둔 목소리가 있습니다. 지금은 마법사 목소리로 시전합니다.') : '주문을 외쳐 녹음해 두면, 시전할 때 내 목소리가 나갑니다.'}</p>${S.recNote ? `<p class="hint" role="status">${esc(S.recNote)}</p>` : ''}<div class="row">${got ? `${btn('recplay', '들어 보기', { arg: s.id })}${btn('rec', '다시 녹음하기', { arg: s.id })}${mix.who === 'me' ? btn('who', '마법사 목소리로 바꾸기', { arg: 'w' }) : btn('who', '내 목소리로 바꾸기', { arg: 'me' })}` : btn('rec', '녹음하기', { arg: s.id })}</div>`}</div>`;
}
const soundCard = () => {
  const bar = (k, t) => `<label class="vol"><span>${t}</span><input type="range" min="0" max="100" step="5" value="${Math.round(mix[k] * 100)}" data-vol="${k}" style="--v:${Math.round(mix[k] * 100)}%"></label>`, n = SPELLS.filter(s => have.has(s.id)).length;
  return `<div class="card"><h3>소리</h3>${bar('music', '배경음악')}${bar('fx', '효과음')}${bar('voice', '주문 목소리')}</div>
<div class="card"><h3>시전할 때 나오는 목소리</h3>${seg('who', mix.cast ? mix.who : 'off', [['w', '여자 마법사'], ['m', '남자 마법사'], ['me', '내 녹음'], ['off', '끄기']])}<p class="dim">${mix.cast ? '마법사 목소리는 AI로 만들었습니다. ' : ''}${mix.cast && mix.who === 'me' ? '녹음하지 않은 주문은 마법사 목소리로 나갑니다. ' : ''}고급에서는 직접 외치기 때문에 처음에는 꺼 두었습니다.</p><label><input type="checkbox" data-chk="castAdv"${mix.castAdv ? ' checked' : ''}${mix.cast ? '' : ' disabled'}>고급에서도 목소리 나오게 하기</label></div>
<div class="card rec"><h3>내 목소리 녹음</h3>${S.rec ? recLive(byId[S.rec]) : `<p>주문을 누르면 바로 녹음합니다. 지금까지 ${n} / 16개를 녹음했습니다. 녹음은 이 기기에만 저장됩니다.</p>${S.recNote ? `<p class="hint" role="status">${esc(S.recNote)}</p>` : ''}<div class="recs">${SPELLS.map(s => btn('rec', `${s.kr}${have.has(s.id) ? ICON.ok : ''}`, { arg: s.id, cls: have.has(s.id) ? 'got' : '', label: `${s.kr} ${have.has(s.id) ? '다시 녹음하기' : '녹음하기'}` })).join('')}</div>${n ? btn('recwipe', S.sure === 'rec' ? '정말 모두 지우기' : '녹음 모두 지우기') : ''}`}</div>`;
};

// 주문책에만 있는 주문 한 줄. 펼치면 자세한 내용이 나온다
const detail = s => `${s.en ? `<p><b>영어 발음</b> ${esc(s.en)}</p>` : ''}<div class="ref">${s.path ? sketch(s.path) : ''}<div><b>알려진 동작</b><ol>${s.move.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div></div><p class="dim">${s.known ? '동작 방향은 자료에 나오지만 자료마다 모양이 다를 수 있습니다.' : '모양이나 방향이 자료에 분명하게 나오지 않습니다.'} 출처: ${esc(s.src)}</p>${VOICED.has(s.id) ? btn('speak', '발음 듣기', { arg: s.id }) : ''}`;
const entry = s => `<details class="lore" data-id="${s.id}" data-cat="${s.cat}" data-find="${key(s)}"${S.open === s.id ? ' open' : ''}><summary><b>${esc(s.kr)}</b><i lang="en">${esc(s.name)}</i><span>${esc(s.effect)}</span></summary><div class="body">${S.open === s.id ? detail(s) : ''}</div></details>`;
// 찾는 말과 갈래에 맞지 않는 주문을 감춘다. 글자를 치는 동안 화면을 다시 만들지 않아야 한글 입력이 끊기지 않는다
export function sift() {
  const w = flat(S.find.trim()), on = !!(w || S.cat); let n = 0;
  panel.querySelectorAll('[data-find]').forEach(e => { const ok = (!S.cat || e.dataset.cat === S.cat) && (!w || e.dataset.find.includes(w)); e.hidden = !ok; n += ok; });
  panel.querySelectorAll('.list').forEach(e => { const ok = !!e.querySelector('[data-find]:not([hidden])'); e.hidden = !ok; if (e.previousElementSibling?.tagName === 'H3') e.previousElementSibling.hidden = !ok; });
  panel.querySelectorAll('.group').forEach(e => { e.hidden = !e.querySelector('[data-find]:not([hidden])'); }); panel.querySelectorAll('section').forEach(e => { e.hidden = !e.querySelector('[data-find]:not([hidden])'); });
  const c = panel.querySelector('.now'); if (c) c.hidden = on; $('#found').textContent = !on ? '' : n ? `주문 ${n}개를 찾았습니다.` : '맞는 주문이 없습니다. 다른 말로 찾아 보세요.'; $('#found').hidden = !on;
}
export function unfold(id) { panel.querySelectorAll('.lore[open]').forEach(e => { if (e.dataset.id !== id) e.open = false; }); const e = panel.querySelector(`.lore[data-id="${id}"]`), b = e?.querySelector('.body'); if (b && !b.innerHTML) b.innerHTML = detail(find[id]); return e; }

// 퀴즈 한 문제
function ask() {
  const Z = S.z, q = Z.list[Z.i], a = find[q.s], over = q.pick !== null, ok = q.pick === q.hit, mine = over && !ok && find[q.opts[q.pick].s];
  return `<div class="steps" role="img" aria-label="10문제 가운데 ${Z.i + 1}번째">${Z.list.map((x, i) => `<i class="${x.pick !== null ? (x.pick === x.hit ? 'ok' : 'no') : i === Z.i ? 'now' : ''}"></i>`).join('')}</div>
<div class="ask"><p class="dim">문제 ${Z.i + 1}. ${TYPE[q.t]}</p>${q.lead ? `<p class="big">${q.lead}</p>` : ''}${q.big ? `<p class="word"${q.t === 'read' ? ' lang="en"' : ''}>${esc(q.big)}</p>` : ''}<h2>${q.ask}</h2>${q.t === 'shape' ? '<p class="dim">주황 점이 시작하는 곳입니다.</p>' : ''}</div>
<div class="choices num${q.wide ? ' wide' : ''}${q.t === 'shape' ? ' runes' : ''}">${q.opts.map((o, i) => btn('zpick', o.rune ? rune(byId[o.rune]) : esc(o.text), { arg: i, cls: over ? (i === q.hit ? 'hit' : i === q.pick ? 'out' : 'rest') : '', off: over, label: o.rune ? `그림 ${i + 1}. ${byId[o.rune].steps.join(', ')}` : '' })).join('')}</div>
${over ? `<div class="card" role="status"><h3>${ok ? '맞았습니다' : '틀렸습니다'}</h3><p><b>${esc(a.kr)}</b> <span lang="en">${esc(a.name)}</span></p><p>${esc(a.effect)}.</p>${q.t === 'order' || q.t === 'move' || q.t === 'shape' ? `<ol>${a.steps.map(t => `<li>${t}</li>`).join('')}</ol>` : ''}${mine ? `<p class="dim">고른 답: ${esc(mine.kr)}. ${esc(mine.effect)}.</p>` : ''}</div>` : ''}<div class="row">${over ? btn('znext', Z.i + 1 < ROUND ? '다음 문제' : '결과 보기', { cls: 'go' }) : ''}${q.t === 'hear' || (over && VOICED.has(q.s)) ? btn('zhear', q.t === 'hear' ? '다시 듣기' : '발음 듣기') : ''}</div>`;
}

const VIEW = {
  intro: () => '',
  home() {
    return `<h2>어떻게 연습할까요?</h2>${modes()}<div class="row">${btn('go', '연습 시작', { arg: 'practice', cls: 'go' })}${btn('go', '미션 시작', { arg: 'mission' })}</div><div class="card mywand">${wandPic('my')}${btn('go', '지팡이 꾸미기', { arg: 'wand' })}</div>${FAN}`;
  },
  wand() {
    const dot = (k, v) => k === 'glow' ? `rgb(${v[1]})` : k === 'sleeve' ? v[1] : v[2];
    return `<div><h2>내 지팡이</h2><p>완성된 지팡이를 고르거나 부품을 하나씩 바꿔 보세요.</p></div><div class="wands">${PRESETS.map((p, i) => btn('preset', `${wandPic(i)}${p.kr}`, { arg: i, on: same(p) })).join('')}</div><div class="row">${btn('trywand', '휘둘러 보기', { cls: 'go' })}${btn('luck', '무작위로 만들기')}</div>
${Object.entries(PARTS).map(([k, p]) => `<div class="part"><h3>${p.kr}</h3><div class="row">${Object.entries(p.list).map(([id, v]) => btn('part', `${v.length > 1 ? `<span class="dot" style="background:${dot(k, v)}"></span>` : ''}${v[0]}`, { arg: `${k}:${id}`, on: my[k] === id })).join('')}</div></div>`).join('')}`;
  },
  guess() {          // 초급의 문제 풀기
    const q = S.q, s = byId[q.id];
    return `<div class="seg">${btn('step', '주문 보기', { arg: 'demo', on: false })}${btn('step', '문제 풀기', { arg: 'quiz', on: true })}</div><h2>${q.type === 'move' ? '이 동작은 어떤 주문일까요?' : '이 효과는 어떤 주문일까요?'}</h2>${choices('answer', q.opts, q.out, q.ok && q.id)}
${q.note ? `<p class="hint" role="status">${q.note}</p>` : ''}${q.ok ? `<div class="card" role="status"><h3>맞았습니다</h3><p>${s.kr}. ${s.effect}.</p></div>${btn('next', '다음 문제', { cls: 'go' })}` : q.type === 'fx' ? btn('replay', '효과 다시 보기') : ''}<p class="dim">맞힌 주문 ${SPELLS.filter(x => S.stars[x.id]).length} / 16</p>`;
  },
  practice() {
    if (S.mode === 'beg' && S.step === 'quiz' && S.q) return VIEW.guess();
    const beg = S.mode === 'beg', s = S.spell, i = SPELLS.indexOf(s), r = S.res, demoing = S.step === 'demo', got = S.stars[s.id] || 0;
    const next = S.step === 'trace' ? '이제 안내선 없이 해 보세요.' : got >= 3 ? '완벽합니다.' : S.mode === 'mid' ? '2단계에서 지팡이를 들고 휘둘러 보세요.' : S.mode === 'cam' ? '고급에서 주문까지 외치면 별 3개입니다.' : '정확도 85점을 넘기면 별 3개입니다.';
    return `<div><h2>${s.name}</h2>${chant(s, demoing)}<p>${s.effect}. ${stars(S.stars[s.id])}</p></div>
${seg('step', S.step, beg ? [['demo', '주문 보기'], ['quiz', '문제 풀기']] : [['demo', '시범'], ['trace', '따라 그리기'], ['solo', '혼자 하기']])}
${demoing ? `<ol>${s.steps.map(t => `<li>${t}</li>`).join('')}</ol>${beg ? btn('step', '문제 풀기', { arg: 'quiz', cls: 'go' }) : btn('step', S.mode === 'mid' ? '따라 그리기' : '따라 휘두르기', { arg: 'trace', cls: 'go' })}` : !ready() ? prep() : `${checks()}${r?.ok ? `<p class="big">${r.up ? '새 별을 얻었습니다. ' : '주문이 발동했습니다. '}${next}</p><div class="row">${S.step === 'trace' ? btn('step', '혼자 하기', { arg: 'solo', cls: 'go' }) : btn('spell', '다음 주문', { arg: SPELLS[(i + 1) % 16].id, cls: 'go' })}${S.mode === 'mid' && S.step === 'solo' && got < 3 ? btn('mode', '중급 2단계로', { arg: 'cam' }) : ''}</div>` : ''}${r && r.shape && r.dir && r.voice === false && r.said ? btn('learn', `“${esc(r.said)}”도 맞는 발음으로 기억하기`) : ''}`}
<div class="row">${btn('speak', '발음 듣기')}${S.stars[s.id] ? btn('show', '효과 다시 보기') : ''}</div>
${S.mode === 'adv' && !demoing && !voiceOn() ? `<p class="warn">${S.voiceErr || '이 브라우저는 음성 인식을 지원하지 않습니다.'} 지금은 동작만 확인합니다.</p>` : ''}${recCard(s)}${list('spell')}<p class="dim">동작 출처: ${s.src}</p>`;
  },
  mission() {
    const m = mission(), a = byId[m.ans[0]], alt = m.ans[1] && byId[m.ans[1]], last = S.m + 1 >= MISSIONS.length;
    return `<div><p class="dim">미션 ${S.m + 1} / ${MISSIONS.length}</p><h2>${m.title}</h2></div><p class="big">${m.ask}</p>
${S.fix ? `<div class="card done" role="status"><h3>해결했습니다</h3><p>${m.done}</p><p>${stars(S.solved[m.id])} 정답: ${a.kr}${alt ? ` 또는 ${alt.kr}` : ''}</p></div><div class="row">${btn('m', last ? '처음 미션으로' : '다음 미션', { arg: (S.m + 1) % MISSIONS.length, cls: 'go' })}${btn('m', '다시 하기', { arg: S.m })}</div>`
    : `${S.mode === 'beg' ? choices('choose', S.opts, S.out, S.fixing && S.opts.find(x => m.ans.includes(x))) : ready() ? `<p class="dim">${S.mode === 'adv' ? '알맞은 주문을 떠올려 동작과 함께 외치세요.' : S.mode === 'mid' ? '알맞은 주문을 떠올려 그 동작을 화면에 그리세요.' : '알맞은 주문을 떠올려 지팡이를 휘두르세요.'}</p>` : prep()}${S.note ? `<p class="hint" role="status">${esc(S.note)}</p>` : ''}${S.hint ? `<div class="card"><p>${m.hint}</p>${S.hint > 1 ? `<p class="kr">${a.kr}</p><p class="dim">${a.effect}.</p>` : ''}${S.hint > 2 ? `<ol>${a.steps.map(t => `<li>${t}</li>`).join('')}</ol>` : ''}</div>` : ''}${S.hint < (S.mode === 'beg' ? 1 : 3) ? btn('hint', ['힌트 보기', '주문 이름 보기', '동작 보기'][S.hint]) : ''}`}
<div class="list seals">${MISSIONS.map((q, i) => btn('m', `<b${S.solved[q.id] ? ' class="seal"' : ''}>${i + 1}</b>${stars(S.solved[q.id])}`, { arg: i, on: i === S.m, label: `미션 ${i + 1} ${q.title}${S.solved[q.id] ? ' 해결함' : ''}` })).join('')}</div>`;
  },
  quiz() {
    const Z = S.z, bank = all(), seen = S.log.seen, wrong = bank.filter(e => seen[e.id] === 0).length; if (Z.on === 'play') return ask();
    const again = wrong ? btn('zstart', '틀린 문제부터 풀기', { arg: 'wrong' }) : '';
    if (Z.on === 'end') {
      const n = Z.list.filter(q => q.pick === q.hit).length, say = n === ROUND ? '하나도 틀리지 않았습니다.' : n >= 7 ? '잘했습니다. 틀린 주문만 다시 보면 됩니다.' : n >= 4 ? '절반쯤 익혔습니다. 틀린 주문을 주문책에서 다시 읽어 보세요.' : '처음에는 낯선 이름이 많습니다. 주문책을 읽고 다시 풀어 보세요.';
      return `<div><h2>${ROUND}문제 가운데 ${n}문제를 맞혔습니다</h2><p>${say}${Z.top ? ' 지금까지 가장 높은 점수입니다.' : ''}</p></div><div class="row">${btn('zstart', '새로 10문제 풀기', { cls: 'go' })}${again}</div>
<h3>이번에 나온 주문</h3><div class="score">${Z.list.map(q => { const s = find[q.s], ok = q.pick === q.hit; return btn('peek', `${ICON[ok ? 'ok' : 'no']}<b>${s.kr}</b><span>${s.effect}</span>`, { arg: s.id, cls: ok ? 'ok' : 'no', label: `${ok ? '맞힘' : '틀림'}. ${s.kr}. ${s.effect}. 주문책에서 보기` }); }).join('')}</div><p class="dim">누르면 주문책에서 그 주문을 볼 수 있습니다.</p>`;
    }
    const done = bank.filter(e => seen[e.id] !== undefined).length;
    return `<div><h2>퀴즈</h2><p class="big">주문책에 있는 주문 ${ALL.length}개로 만든 문제가 ${bank.length.toLocaleString('ko')}개 있습니다. 한 번에 10문제씩, 보기 네 개 가운데 하나를 고릅니다.</p></div>
<div class="row">${btn('zstart', '시작하기', { cls: 'go' })}${again}</div>
<div class="card"><h3>지금까지</h3><div class="level still" role="img" aria-label="풀어 본 문제 ${done}개"><i style="transform:scaleX(${done / bank.length})"></i></div><dl class="tally"><dt>풀어 본 문제</dt><dd>${done.toLocaleString('ko')} / ${bank.length.toLocaleString('ko')}</dd><dt>다시 풀 문제</dt><dd>${wrong}</dd><dt>가장 높은 점수</dt><dd>${S.log.rounds ? `${S.log.best} / ${ROUND}` : '아직 없음'}</dd></dl></div>
<p class="dim">풀지 않은 문제가 먼저 나오고, 틀린 문제는 맞힐 때까지 다시 나옵니다.${matchMedia('(hover:hover)').matches ? ' 숫자 키 1~4로 고르고 엔터 키로 넘어갈 수 있습니다.' : ''}</p>`;
  },
  book() {
    const n = SPELLS.reduce((k, s) => k + (S.stars[s.id] || 0), 0), s = S.spell;
    return `<div><h2>주문책</h2><p>주문 ${ALL.length}개가 실려 있습니다. 모은 별 ${n} / 48, 해결한 미션 ${Object.keys(S.solved).length} / ${MISSIONS.length}</p></div>
<div class="find"><input type="search" id="find" placeholder="이름이나 효과로 찾기" aria-label="주문 찾기" value="${esc(S.find)}" autocomplete="off" spellcheck="false"><select data-sel="cat" aria-label="갈래"><option value="">모든 갈래</option>${Object.entries(CATS).map(([k, t]) => `<option value="${k}"${S.cat === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div><p id="found" class="dim" role="status"></p>
${S.open ? '' : `<div class="card now"><h3>${s.name}</h3>${chant(s, true)}<p>${s.effect}.</p><ol>${s.steps.map(t => `<li>${t}</li>`).join('')}</ol><div class="row">${btn('train', '연습하기', { cls: 'go' })}${btn('speak', '발음 듣기')}</div></div>`}
<section><h2 class="sub">연습할 수 있는 주문</h2>${list('pick')}</section>
<section><h2 class="sub">더 읽어 볼 주문</h2><p>모양이나 순서가 정확하지 않아 연습과 미션에는 나오지 않습니다. 여기에서 읽고 퀴즈로 익히세요.</p>${Object.entries(CATS).map(([k, t]) => { const L = LORE.filter(x => x.cat === k); return `<div class="group"><h3>${t} <small>${L.length}</small></h3>${L.map(entry).join('')}</div>`; }).join('')}<p class="dim">한글 이름은 원래 발음을 따라 적은 것이라 한국어판 책과 다를 수 있습니다.</p></section>`;
  },
  setup() {
    const k = inp(), cam = S.mode === 'cam' || S.mode === 'adv';
    return `<h2>설정</h2>${modes()}${soundCard()}${!cam ? '' : `<div class="card"><h3>지팡이 따라가기</h3>${seg('input', k, [['sticker', '스티커', !!S.busy], ['finger', '검지 끝', !!S.busy], ...(S.mode === 'adv' ? [['touch', '화면에 그리기', !!S.busy]] : [])])}<p>${{ sticker: '지팡이 끝에 감은 스티커의 색을 따라갑니다. 배경과 옷에 없는 선명한 색이 좋습니다.', finger: '지팡이 없이 검지 끝을 따라갑니다. 처음 한 번 인식 기능을 내려받습니다.', touch: '마우스나 손가락으로 화면에 그립니다. 카메라는 쓰지 않습니다.' }[k]}</p>${err()}
${k === 'touch' ? '' : `<div class="row">${S.cam ? btn('camoff', '카메라 끄기') : btn('cam', S.busy ? '준비 중' : '카메라 켜기', { cls: 'go', off: !!S.busy })}${S.cam && k === 'sticker' && !S.calib ? btn('recal', '스티커 색 다시 등록') : ''}</div>${S.cams.length > 1 && S.cam ? `<label>카메라 <select data-sel="cam">${S.cams.map((c, i) => `<option value="${esc(c.deviceId)}"${c.deviceId === S.camId ? ' selected' : ''}>${esc(c.label || `카메라 ${i + 1}`)}</option>`).join('')}</select></label>` : ''}`}</div>${S.calib ? prep() : ''}${k === 'touch' ? '' : `<div class="card"><h3>연습 화면</h3>${seg('look', S.look, [['first', '1인칭 시점'], ['mirror', '카메라 화면']])}<p>${S.look === 'first' ? '지팡이를 쥔 손이 보이고, 카메라는 구석에 작게 나옵니다.' : '카메라에 비친 내 모습 위에 빛 자국만 그립니다.'}</p></div>`}`}
${S.mode !== 'adv' ? '' : `<div class="card"><h3>주문 듣기</h3>${!Voice.supported ? '<p class="warn">이 브라우저는 음성 인식을 지원하지 않아 동작만 확인합니다. 크롬이나 엣지를 쓰면 주문도 확인할 수 있습니다.</p>' : `${S.voiceErr ? `<p class="warn">${S.voiceErr}</p>${btn('remic', '마이크 다시 시도')}` : `<p>${ready() ? '주문을 말해 보세요. <b id="mic">아직 들린 말이 없습니다.</b>' : '입력 준비가 끝나면 여기서 마이크를 시험할 수 있습니다.'}</p>`}<p class="dim">소리는 브라우저의 음성 인식 서비스로 보내질 수 있습니다. 영상은 이 기기 안에서만 처리합니다.</p>`}</div>`}
<div class="card"><h3>기록</h3><p>별과 미션 기록은 이 브라우저에만 저장됩니다.</p>${btn('wipe', S.sure === 'all' ? '정말 지우기' : '기록 지우기')}</div>${FAN}`;
  },
};
const SPEAKER = m => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5v5h4l5.5 4.5v-14L7 9.5z" fill="currentColor"/>${m ? '<path d="M16 9l5.5 6M21.5 9L16 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>' : '<path d="M15.8 8.6a5 5 0 010 6.8M18.4 6a8.6 8.6 0 010 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>'}</svg>`;
let shown = '';
// 휴대폰에서는 그림이 위에 붙어 있다. 화면이 바뀌면 제목이 가려지지 않게 맨 위로 올린다
export const narrow = () => innerWidth <= 820 && innerHeight > 500, toTop = () => { if (narrow()) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
export function draw() {
  const f = document.activeElement, key = panel.contains(f) && f.dataset.act ? `[data-act="${f.dataset.act}"]${f.dataset.arg !== undefined ? `[data-arg="${f.dataset.arg}"]` : ''}` : '';
  panel.innerHTML = VIEW[S.view](); if (S.view === 'book') sift(); const page = S.view + (S.view === 'quiz' ? S.z.on + S.z.i : S.spell.id + S.m + S.step); if (page !== shown) { shown = page; panel.scrollTop = 0; toTop(); }
  if (key) panel.querySelector(key)?.focus({ preventScroll: true });
  document.body.dataset.view = S.view; document.body.dataset.pen = inp() === 'touch' && S.mode !== 'beg' && (S.view === 'mission' || (S.view === 'practice' && S.step !== 'demo')) ? 'on' : '';      // 그리는 화면에서만 스크롤을 막는다
  document.body.dataset.q = S.view === 'quiz' && S.z.on === 'play' ? S.z.list[S.z.i].t : ''; $('#mode').textContent = MODE[S.mode].kr;
  document.querySelectorAll('nav button').forEach(b => b.dataset.view === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); drawMute();
}
export function drawMute() { const b = $('#mute'); b.innerHTML = SPEAKER(mix.mute); b.setAttribute('aria-pressed', mix.mute); b.setAttribute('aria-label', mix.mute ? '소리 켜기' : '소리 끄기'); }
export const lit = z => { const n = panel.querySelectorAll('.kr.live span'); n.forEach((e, i) => e.classList.toggle('on', z > 0 && i < Math.ceil(z * n.length))); };
