// 여러 화면이 함께 쓰는 HTML 조각
import { t, lang } from './lang.js';
import { coins } from './purse.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor"/></svg>';
export const ICON = { ok: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5L7.2 14L15 4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', no: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>', wait: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9H14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' };
const ARROW = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11.5 3L5 9L11.5 15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const btn = (act, text, o = {}) => `<button data-act="${act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${o.on !== undefined ? ` aria-pressed="${o.on}"` : ''}${o.label ? ` aria-label="${esc(o.label)}"` : ''}${o.off ? ' disabled' : ''}${o.more || ''}>${text}</button>`;
export const seg = (act, now, items) => `<div class="seg">${items.map(([k, t, off, l]) => btn(act, t, { arg: k, on: now === k, off, more: l ? ` lang="${l}"` : '' })).join('')}</div>`;
// 돌아가는 단추. 한 화면의 맨 위 왼쪽에 놓는다
export const back = (label, act, arg) => btn(act, `${ARROW}<span>${label}</span>`, { arg, cls: 'back' }), top = (label, act, arg, more = '') => `<div class="top">${back(label, act, arg)}${more}</div>`;
export const stars = n => `<span class="stars" role="img" aria-label="${t.stars(n || 0)}">${[1, 2, 3].map(i => `<i${i <= (n || 0) ? ' class="on"' : ''}></i>`).join('')}</span>`;
export const rune = s => { const p = s.pts[0]; return `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${s.path}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${p.x}" cy="${p.y}" r="8" class="dot0"/></svg>`; };
export const sketch = d => `<svg viewBox="-6 -4 112 108" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 10"/></svg>`;          // 정확하지 않은 모양은 점선으로 그린다
export const soft = s => s.replace(/[가-힣]{6,}/g, w => { const i = w.length >> 1; return `${w.slice(0, i)}<wbr>${w.slice(i)}`; });          // 여섯 글자가 넘는 이름은 좁은 칸에서 가운데를 나눈다. 한 글자만 다음 줄로 떨어지지 않게
export const glue = s => s.replace(/’(?=[가-힣])/g, '’\u2060');          // 닫는 따옴표와 조사가 다른 줄로 갈라지지 않게 붙인다
export const num = n => n.toLocaleString(lang);
// 돈: 금화(갈레온)와 은화(시클). bare가 없으면 화면을 읽어 주는 프로그램에 단위까지 읽힌다
export const money = n => { const { g, s } = coins(n); return `<span class="money" role="img" aria-label="${esc(t.purse.say(g, s))}">${g ? `<i class="g"></i>${num(g)}` : ''}${s || !g ? `${g ? ' ' : ''}<i class="s"></i>${s}` : ''}</span>`; };
export const purse = n => btn('modal', money(n), { arg: 'purse', cls: 'purse', label: `${t.purse.title}. ${t.purse.say(coins(n).g, coins(n).s)}` });
