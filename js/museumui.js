// 박물관: 전시실(갈래마다 전시품 목록), 전시품 한 점, 그림 속
import { S } from './state.js';
import { t } from './lang.js';
import { SECT, ITEMS, item, wing, at, owned, mine, price } from './museum.js';
import { have, enough } from './purse.js';
import { btn, top, money, purse, ICON, soft } from './bits.js';

const COLS = 10, pic = id => { const i = at(id); return `<i class="th" style="--x:${i % COLS};--y:${Math.floor(i / COLS)}"></i>`; };
const cell = e => { const has = owned(e.id), n = t.museum.items[e.id][0]; return btn('see', `${pic(e.id)}<span>${soft(n)}</span>${has ? `<b class="mine">${ICON.ok}</b>` : money(price(e))}`, { arg: e.id, cls: has ? 'got' : 'no', label: `${n}. ${has ? t.museum.has : t.purse.say(e.cost, 0)}` }); };
function hall() {
  const M = t.museum, n = mine().length, L = wing(S.mu.sec);
  return `<div class="hd"><h2>${M.title}</h2>${purse(have())}</div><p>${n ? M.about : M.first}</p><p class="dim">${M.count(n, ITEMS.length)}</p>
<div class="tabs" role="group" aria-label="${M.wings}">${SECT.map(k => btn('wing', `${M.sect[k]}<small>${wing(k).filter(e => owned(e.id)).length}/${wing(k).length}</small>`, { arg: k, on: S.mu.sec === k })).join('')}</div>
<div class="shelf">${L.map(cell).join('')}</div>`;
}
function one() {
  const M = t.museum, e = item(S.mu.id), L = wing(e.s), i = L.indexOf(e), n = L.length, has = owned(e.id), [name, text] = M.items[e.id], short = price(e) - have();
  return `${top(t.back.museum, 'tab', 'museum', purse(have()))}<div><p class="dim">${M.sect[e.s]} ${i + 1} / ${n}</p><h2>${name}</h2></div><p>${text}</p>
${has ? `<div class="row">${btn('play', M.play, { cls: e.room ? '' : 'go' })}${e.room ? btn('walk', M.walk, { cls: 'go' }) : ''}</div>${S.mu.new ? `<p class="big" role="status">${M.won}</p>` : ''}` : `<div class="card buy"><p class="word">${money(price(e))}</p>${enough(price(e)) ? btn('buy', M.buy(e.cost), { arg: e.id, cls: 'go' }) : `<p>${M.short(short)}</p>${btn('tab', M.earn, { arg: 'quiz', cls: 'go' })}`}</div>`}
<div class="row turn">${btn('see', M.prev, { arg: L[(i + n - 1) % n].id })}${btn('see', M.next, { arg: L[(i + 1) % n].id })}</div>`;
}
const room = () => { const M = t.museum, [name, text] = M.items[S.mu.id]; return `${top(M.out, 'see', S.mu.id)}<h2>${name}</h2><p>${text}</p><p class="dim">${M.look}</p>`; };
export function museum() { return ({ hall, item: one, room })[S.mu.on](); }
