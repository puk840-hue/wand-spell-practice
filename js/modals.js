// 따로 띄우는 창: 연습 수준 설명, 녹음실, 지갑
import { SPELLS, YEARS, byId, ofYear } from './spells.js';
import { S, MODES } from './state.js';
import { mine } from './lab.js';
import { mix } from './audio.js';
import { got } from './record.js';
import { store } from './store.js';
import { LV, PAY, BONUS, ROUND } from './bank.js';
import { t, lang } from './lang.js';
import { have, RATE } from './purse.js';
import { esc, btn, money, soft, ICON } from './bits.js';

const head = s => `<h2 tabindex="-1">${s}</h2>`;
export const recLive = s => `<p><b>${t.rec.shout(s.title)}</b> ${t.rec.auto}</p><div class="level" role="presentation"><i id="level"></i></div>${btn('recstop', t.rec.stop, { cls: 'go' })}`;

// 네 가지 수준이 어떻게 다른지. 여기에서 바로 고를 수도 있다
const levels = () => `${head(t.mode.title)}<div class="lvx">${MODES.map(k => `<section${S.mode === k ? ' class="on"' : ''}><h3>${t.mode[k].full}</h3><p>${t.mode[k].text}</p><p class="dim">${t.mode[k].earn}</p>${S.mode === k ? `<p class="here">${ICON.ok}${t.mode.now}</p>` : btn('mode', t.mode.pick, { arg: k, label: `${t.mode[k].full} ${t.mode.pick}` })}</section>`).join('')}</div>`;

// 녹음실: 위에는 지금 고른 주문 하나, 아래에는 주문 이름만 모아 둔 목록
export const takes = () => [...YEARS, 0].flatMap(ofYear).concat(mine());          // 녹음할 수 있는 주문을 목록의 차례대로
export const recNow = () => byId[S.recAt] && takes().includes(byId[S.recAt]) ? byId[S.recAt] : takes().find(s => !got(s.id)) || SPELLS[0];
function rec() {
  const R = t.rec, L = takes(), s = recNow(), own = got(s.id), n = L.filter(q => got(q.id)).length, on = S.rec === s.id, free = L.find(q => !got(q.id) && q !== s);
  const one = q => btn('recsee', `${got(q.id) ? ICON.ok : ''}<span>${soft(q.title)}</span>`, { arg: q.id, on: q === s, cls: got(q.id) ? 'have' : '', label: `${q.title}. ${got(q.id) ? R.has : R.hasnt}` });
  const part = (key, name, l) => l.length ? `<details class="yr" data-y="rec${key}"${S.fold[`rec${key}`] ?? l.includes(s) ? ' open' : ''}><summary>${name}<b>${l.filter(q => got(q.id)).length} / ${l.length}</b></summary><div class="names">${l.map(one).join('')}</div></details>` : '';
  return `${head(R.room)}<p class="dim">${R.sum(n, L.length)} ${R.local}</p>
<div class="card rec focus"><p class="word">${esc(s.title)}</p><p class="dim" lang="en">${esc(lang === 'ko' ? `${s.name}, ${s.pron}` : s.pron)}</p>${on ? recLive(s) : `<p>${own ? R.has : R.hasnt}</p>${S.recNote ? `<p class="hint" role="status">${esc(S.recNote)}</p>` : ''}<div class="row">${btn('rec', own ? R.again : R.go, { arg: s.id, cls: own ? '' : 'go' })}${own ? btn('recplay', R.play, { arg: s.id }) : ''}${btn('speak', R.model, { arg: s.id })}</div>`}
<div class="row turn">${btn('recstep', R.prev, { arg: -1, off: on })}${btn('recstep', R.next, { arg: 1, off: on })}${free ? btn('recsee', R.free, { arg: free.id, off: on, cls: own ? 'go' : '' }) : ''}</div></div>
<div class="years">${[...YEARS, 0].map(y => part(y, t.year(y), ofYear(y))).join('')}${part('lab', t.lab.own, mine())}</div>${n ? `<div class="row">${btn('who', mix.who === 'me' && mix.cast ? R.wizard : R.me, { arg: mix.who === 'me' && mix.cast ? 'w' : 'me' })}${btn('recwipe', S.sure === 'rec' ? R.sure : R.wipe, { cls: 'plain' })}</div>` : ''}`;
}

// 지갑: 얼마가 있고, 어떻게 벌고, 어디에 쓰는지
function purse() {
  const P = t.purse, gift = store.get('gift', 0);
  return `${head(P.title)}<div class="card cash"><i class="coin g"></i><i class="coin s"></i><p class="big">${money(have())}</p><p class="dim">${P.rate(RATE)}</p></div>
<h3>${P.earn}</h3><dl class="tally three"><dt>${t.quiz.level}</dt><dd>${P.one}</dd><dd>${P.all}</dd>${LV.map(k => `<dt>${t.quiz.lv[k][0]}</dt><dd>${money(PAY[k])}</dd><dd>${money(PAY[k] * ROUND + BONUS[k])}</dd>`).join('')}</dl><h3>${P.spend}</h3><p>${P.where}</p>${gift ? `<p class="dim">${P.gift(gift)}</p>` : ''}<div class="row">${btn('tab', t.nav.quiz, { arg: 'quiz', cls: 'go' })}${btn('tab', t.nav.museum, { arg: 'museum' })}${btn('tab', t.nav.wand, { arg: 'wand' })}</div>`;
}
export const MODAL = { levels, rec, purse };
