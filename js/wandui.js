// 내 지팡이: 부품 갈래를 고르고, 끼워 보고, 갈레온으로 연다
import { S } from './state.js';
import { t } from './lang.js';
import { my, PARTS, PRESETS, FREE, same, cost, opened, lack, price } from './wand.js';
import { have, enough, RATE } from './purse.js';
import { btn, money, purse, LOCK } from './bits.js';

// 갈래. 옷과 손은 두 부품을 한 화면에서 고른다
export const TABS = { preset: [], wood: ['wood'], body: ['body'], grip: ['grip'], metal: ['metal'], glow: ['glow'], trail: ['trail'], robe: ['robe', 'sleeve'], hand: ['skin', 'hand'] };
const tag = n => n ? `<em>${LOCK}${money(n * RATE)}</em>` : '';
const say = (name, n) => n ? `${name}. ${t.wand.locked(n)}` : name;
// 모양을 고르는 부품은 그 부품만 바꾼 지팡이 그림으로, 색을 고르는 부품은 색으로 보여 준다
// 완성품과 부품의 그림은 assets/ui/wands.webp에 모아 두었다: 가로 5칸, 완성품 12개, 몸통, 손잡이의 차례
const BASE = { body: PRESETS.length, grip: PRESETS.length + Object.keys(PARTS.body).length }, shot = i => `<i class="wp" style="--x:${i % 5};--y:${Math.floor(i / 5)}"></i>`;
const look = (k, v) => {
  const c = PARTS[k][v]; if (BASE[k]) return shot(BASE[k] + Object.keys(PARTS[k]).indexOf(v)); if (k === 'trail') return `<canvas data-trail="${v}" width="150" height="84"></canvas>`;
  if (v === 'rainbow') return '<i class="sw glow bow"></i>'; if (k === 'glow') return `<i class="sw glow" style="--c:rgb(${c[0]})"></i>`; if (k === 'hand') return '';
  return `<i class="sw ${k}" style="--c:${c[1] || c[0]};--a:${c[0]};--b:${c[2] || c[0]}"></i>`;
};
const choice = k => `<div class="parts ${['body', 'grip'].includes(k) ? 'wide' : k === 'hand' ? 'two' : ''}" role="group" aria-label="${t.wand[k]}">${Object.keys(PARTS[k]).map(v => { const n = opened(k, v) ? 0 : cost(k, v), name = t.wand.parts[k][v]; return btn('part', `${look(k, v)}<span>${name}</span>${tag(n)}`, { arg: `${k}:${v}`, on: my[k] === v, cls: n ? 'shut' : '', label: say(name, n) }); }).join('')}</div>`;
const presets = () => `<div class="parts wide">${PRESETS.map((p, i) => { const n = price(lack(p)), name = t.wand.presets[i]; return btn('preset', `${shot(i)}<span>${name}</span>${tag(n)}`, { arg: i, on: same(p), cls: n ? 'shut' : '', label: say(name, n) }); }).join('')}</div>`;
export function wand() {
  const N = t.wand, L = lack(), n = price(L), k = S.part, names = L.map(q => { const [a, b] = q.split(':'); return `${N[a]} ${N.parts[a][b]}`; }).join(', ');
  return `<div class="hd"><h2>${N.title}</h2>${purse(have())}</div><p>${N.swing}</p><div class="row">${btn('trywand', N.cast, { cls: 'go' })}${btn('luck', N.luck)}</div>
<div class="tabs" role="group" aria-label="${N.which}">${Object.keys(TABS).map(q => btn('ptab', N.tabs[q], { arg: q, on: k === q })).join('')}</div>
${k === 'preset' ? presets() : TABS[k].map(q => `${TABS[k].length > 1 ? `<h3>${N[q]}</h3>` : ''}${choice(q)}`).join('')}<p class="dim">${k === 'preset' ? N.sets : k === 'hand' ? N.free : N.first(FREE)}</p>
${n ? `<div class="till" role="status"><p><b>${N.trying}</b> ${names}</p><div class="row">${enough(n * RATE) ? btn('unlock', `${N.unlock} ${money(n * RATE)}`, { cls: 'go', label: `${N.unlock} ${t.purse.say(n, 0)}` }) : btn('tab', N.earn, { arg: 'quiz', cls: 'go' })}${btn('undo', N.undo)}</div>${enough(n * RATE) ? '' : `<p class="dim">${N.short(n * RATE - have())}</p>`}</div>` : ''}`;
}
