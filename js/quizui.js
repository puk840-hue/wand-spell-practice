// 퀴즈: 첫 화면(난이도), 문제, 결과, 공책(오답노트와 내가 푼 문제)
import { ALL, byId } from './spells.js';
import { S } from './state.js';
import { t, lang } from './lang.js';
import { all, face, option, LV, PAY, BONUS, ROUND, SOUNDS } from './bank.js';
import { have, enough } from './purse.js';
import { esc, btn, seg, top, rune, num, money, purse, ICON } from './bits.js';
import { marks, ols } from './ui.js';

export const left = () => S.z.list.length && S.z.list.some(q => q.pick === null) ? S.z.list.findIndex(q => q.pick === null) : -1;          // 풀다 만 판에서 아직 풀지 않은 첫 문제
export const PAGE = 20;
const wrongs = () => all().filter(e => S.log.seen[e.id] === 0), done = () => all().filter(e => S.log.seen[e.id] !== undefined);
const answer = (e, o) => !o ? '' : o.rune ? rune(byId[o.rune]) : esc(o.text);

function home() {
  const Q = t.quiz, L = Q.lv[S.lv], bank = all(), n = done().length, w = wrongs().length, at = left();
  return `<div class="hd"><h2>${Q.title}</h2>${purse(have())}</div><p>${Q.about(ALL.length, num(bank.length))}</p>
<div class="card"><h3>${Q.level}</h3>${seg('zlv', S.lv, LV.map(k => [k, Q.lv[k][0]]))}<p>${L[1]}</p><dl class="tally"><dt>${Q.each}</dt><dd>${money(PAY[S.lv])}</dd><dt>${Q.full}</dt><dd>${money(PAY[S.lv] * ROUND + BONUS[S.lv])}</dd></dl></div>
<div class="row">${at >= 0 ? btn('zgo', Q.resume(at + 1), { cls: 'go' }) : ''}${btn('zstart', at >= 0 ? Q.anew : Q.start, { cls: at >= 0 ? '' : 'go' })}</div>
<div class="duo">${btn('znotes', `<b>${Q.notes.wrong}</b><span>${Q.count(w)}</span>`, { arg: 'wrong' })}${btn('znotes', `<b>${Q.notes.all}</b><span>${Q.count(n)}</span>`, { arg: 'all' })}</div>
<div class="card"><h3>${Q.sofar}</h3><div class="level still" role="img" aria-label="${Q.done} ${n}"><i style="transform:scaleX(${n / bank.length})"></i></div><dl class="tally"><dt>${Q.done}</dt><dd>${num(n)} / ${num(bank.length)}</dd><dt>${Q.rounds}</dt><dd>${num(S.log.rounds)}</dd><dt>${Q.best}</dt><dd>${S.log.rounds ? `${S.log.best} / ${ROUND}` : Q.none}</dd></dl></div>
<p class="dim">${Q.order}${matchMedia('(hover:hover)').matches ? ` ${Q.keys}` : ''}</p>`;
}
// 한 문제. 지난 문제로 돌아가면 풀어 둔 모습 그대로 보여 준다
function ask() {
  const Z = S.z, Q = t.quiz, q = Z.list[Z.i], a = byId[q.s], over = q.pick !== null, ok = q.pick === q.hit, mine = over && !ok && byId[q.opts[q.pick].s], move = ['order', 'move', 'shape'].includes(q.t), cost = PAY[Z.lv];
  const hint = over ? '' : btn('zhint', `${Q.hint} ${money(cost)}`, { off: q.cut.length > 0 || !enough(cost), label: Q.hintFor(t.purse.say(0, cost)) });
  return `${top(Z.i ? Q.prev : t.back.quiz, 'zback', undefined, purse(have()))}
<div class="steps" role="img" aria-label="${Q.at(Z.i + 1)}">${Z.list.map((x, i) => `<i class="${x.pick !== null ? (x.pick === x.hit ? 'ok' : 'no') : ''}${i === Z.i ? ' now' : ''}"></i>`).join('')}</div>
<div class="ask"><p class="dim">${Q.no(Z.i + 1)} ${t.bank.type[q.t]}</p>${q.lead ? `<p class="big">${esc(q.lead)}</p>` : ''}${q.big ? `<p class="word"${q.t === 'read' ? ' lang="en"' : ''}>${esc(q.big)}</p>` : ''}<h2>${esc(q.ask)}</h2>${q.t === 'shape' ? `<p class="dim">${Q.dot}</p>` : ''}</div>
<div class="choices num${q.wide ? ' wide' : ''}${q.t === 'shape' ? ' runes' : ''}">${q.opts.map((o, i) => btn('zpick', o.rune ? rune(byId[o.rune]) : esc(o.text), { arg: i, cls: over ? (i === q.hit ? 'hit' : i === q.pick ? 'out' : 'rest') : q.cut.includes(i) ? 'out' : '', off: over || q.cut.includes(i), label: o.rune ? Q.pic(i + 1, byId[o.rune].steps.join(', ')) : '' })).join('')}</div>
${over ? `<div class="card" role="status"><h3>${ok ? Q.right : Q.bad}${q.paid ? `<span class="paid">+${money(q.paid)}</span>` : ''}</h3><p><b>${esc(a.title)}</b> <span lang="en">${esc(lang === 'ko' ? a.name : a.pron)}</span></p><p>${esc(a.effect)}.</p>${q.t === 'kind' ? `<p>${t.book.cat}: ${t.cats[a.cat]}</p>` : ''}${move ? ols(a) : ''}${mine ? `<p class="dim">${esc(Q.mine(mine.title, mine.effect))}</p>` : ''}</div>` : ''}<div class="row">${over ? btn('znext', Z.i + 1 < ROUND ? Q.next : Q.end, { cls: 'go' }) : hint}${SOUNDS.includes(q.t) || over ? btn('zhear', SOUNDS.includes(q.t) ? Q.rehear : t.practice.hear) : ''}${btn('zquit', S.sure === 'quiz' ? Q.sure : Q.quit, { cls: 'plain' })}</div>${!over && !q.cut.length && !enough(cost) ? `<p class="dim">${Q.poor(t.purse.say(0, cost))}</p>` : ''}`;
}
function end() {
  const Z = S.z, Q = t.quiz, L = Z.list.filter(q => q.pick !== null), n = L.filter(q => q.pick === q.hit).length, w = wrongs().length, all = L.length === ROUND;
  return `<div class="hd"><h2>${all ? Q.result(n) : Q.part(L.length, n)}</h2></div><p>${all ? Q.say(n) : Q.half}${Z.top ? ` ${Q.top}` : ''}</p>
<div class="card"><h3>${Q.gain}</h3><dl class="tally"><dt>${Q.byRight(n)}</dt><dd>${money(L.reduce((k, q) => k + q.paid, 0))}</dd>${Z.bonus ? `<dt>${Q.bonus}</dt><dd>${money(Z.bonus)}</dd>` : ''}${Z.spent ? `<dt>${Q.spent}</dt><dd>- ${money(Z.spent)}</dd>` : ''}<dt>${t.purse.now}</dt><dd>${money(have())}</dd></dl></div>
<div class="row">${btn('zstart', Q.again, { cls: 'go' })}${w ? btn('znotes', `${Q.notes.wrong} ${Q.count(w)}`, { arg: 'wrong' }) : ''}${btn('tab', t.back.quiz, { arg: 'quiz' })}</div>
<h3>${Q.list}</h3>${marks(L.map(q => [byId[q.s], q.pick === q.hit]), 'peek', Q.label)}<p class="dim">${Q.peek}</p>`;
}
// 공책의 한 줄. 누르면 정답이 펼쳐진다
const when = m => m ? new Date(m * 6e4).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-GB', { month: 'long', day: 'numeric' }) : '';
function line(e) {
  const Q = t.quiz.notes, q = face(e), a = byId[e.s], ok = S.log.seen[e.id] === 1, [m, , w = 0, p] = S.log.note[e.id] || [], wrong = p && option(e, p), pic = e.t === 'move' ? `<div class="ref">${rune(a)}</div>` : '';
  return `<details class="memo ${ok ? 'ok' : 'no'}" data-id="${esc(e.id)}"><summary>${ICON[ok ? 'ok' : 'no']}<span class="sr">${ok ? Q.right : Q.missed}</span><b>${esc(q.big ? `${q.big}. ${q.ask}` : q.ask)}</b><small>${[t.bank.type[e.t], when(m), w ? Q.times(w) : ''].filter(Boolean).join(' · ')}</small></summary><div class="body">${q.lead ? `<p>${esc(q.lead)}</p>` : ''}${pic}<dl><dt>${Q.answer}</dt><dd>${answer(e, q.show(a))}</dd>${wrong ? `<dt>${Q.mine}</dt><dd>${answer(e, wrong)}</dd>` : ''}</dl><p class="dim">${esc(a.title)}. ${esc(a.effect)}.</p><div class="row">${btn('peek', Q.book, { arg: a.id })}${SOUNDS.includes(e.t) ? btn('speak', t.practice.hear, { arg: a.id }) : ''}</div></div></details>`;
}
function notes() {
  const Z = S.z, Q = t.quiz, N = Q.notes, W = wrongs(), D = done(), at = e => S.log.note[e.id]?.[0] || 0, L = (Z.tab === 'all' ? D : W).slice().sort((a, b) => at(b) - at(a)), n = Z.show || PAGE;
  return `${top(t.back.quiz, 'tab', 'quiz')}<h2>${N.title}</h2>${seg('ztab', Z.tab, [['wrong', `${N.wrong} ${num(W.length)}`], ['all', `${N.all} ${num(D.length)}`]])}
${Z.tab === 'all' ? '' : W.length ? `<p>${N.how}</p>${btn('zstart', Q.wrong, { arg: 'wrong', cls: 'go' })}` : ''}${L.length ? `<div class="notes">${L.slice(0, n).map(line).join('')}</div>` : `<p class="big">${Z.tab === 'all' ? N.empty : D.length ? N.clean : N.empty}</p>${btn('zstart', Q.start, { cls: 'go' })}`}${L.length > n ? btn('zmore', N.more(L.length - n)) : ''}`;
}
export function quiz() { return ({ home, play: ask, end, notes })[S.z.on](); }
