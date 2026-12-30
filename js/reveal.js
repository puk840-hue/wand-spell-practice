// 주문을 획득했을 때 나오는 장면: 지팡이 끝에서 나온 카드가 돌면서 앞면을 보인 뒤, 그 학년의 책장에 꽂힌다. 생김새는 style.css의 #card에 있다
import { ofYear } from './spells.js';
import { has, free } from './state.js';
import { mine } from './lab.js';
import { t, lang } from './lang.js';
import { esc } from './bits.js';

const box = document.querySelector('#card'), LONG = 5000, TILT = 'perspective(1500px) rotateX(36deg)', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let then = null, timer = 0;
export const showing = () => !box.hidden;
const rune = s => { const p = s.pts[0]; return `<svg viewBox="-8 -6 116 112" aria-hidden="true"><path d="${s.path}" pathLength="1"/><circle cx="${p.x}" cy="${p.y}" r="6"/></svg>`; };
const face = s => `<i class="face">${rune(s)}<b>${esc(s.title)}</b>${lang === 'ko' ? `<small lang="en">${esc(s.name)}</small>` : ''}</i>`;
// from: 지팡이 끝의 자리(무대의 0~1). 끝까지 보았거나 눌러서 건너뛰면 done을 부른다
export function reveal(s, from, done) {
  const page = free(s) ? mine().filter(q => q === s || has(q.id)) : ofYear(s.year); let at = page.indexOf(s); const L = at < 6 ? page.slice(0, 6) : page.slice(at - 5, at + 1); at = L.indexOf(s);
  box.innerHTML = `<i class="tome">${L.map(q => `<i class="slot${q !== s && has(q.id) ? ' in' : ''}">${q === s || has(q.id) ? face(q) : ''}</i>`).join('')}</i><i class="fly"><i class="turn"><i class="back"></i>${face(s)}</i></i>`;
  box.setAttribute('aria-label', `${t.school.card}. ${s.title}. ${t.school.skip}`); box.hidden = false; then = done; clearTimeout(timer); timer = setTimeout(skip, calm ? 2600 : LONG);
  const [tome, fly, turn] = ['.tome', '.fly', '.turn'].map(q => box.querySelector(q)), slot = box.querySelectorAll('.slot')[at], mid = e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; };
  tome.style.transform = TILT; if (calm) { tome.hidden = true; return; }
  const B = box.getBoundingClientRect(), F = mid(fly), Q = mid(slot), end = `translate(${Q.x - F.x}px,${Q.y - F.y}px) scale(${Q.w / F.w}) rotateX(36deg)`, o = { duration: LONG, fill: 'both' };
  box.animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .93 }, { opacity: 0 }], o);
  fly.animate([{ transform: `translate(${B.x + from.x * B.width - F.x}px,${B.y + from.y * B.height - F.y}px) scale(.05)`, easing: 'cubic-bezier(.12,.75,.25,1)' }, { transform: 'none', offset: .25, easing: 'ease-in-out' }, { transform: 'translateY(-2%) scale(1.03)', offset: .57, easing: 'cubic-bezier(.55,.05,.75,.95)' }, { transform: end, offset: .73 }, { transform: end }], o);
  turn.animate([{ transform: 'rotateY(-980deg) rotateZ(-8deg)', easing: 'cubic-bezier(.15,.65,.3,1)' }, { transform: 'rotateY(0)', offset: .32 }, { transform: 'rotateY(0)' }], o);
  tome.animate([{ transform: `translateY(46%) ${TILT}`, opacity: 0 }, { transform: `translateY(46%) ${TILT}`, opacity: 0, offset: .40, easing: 'cubic-bezier(.2,.85,.3,1)' }, { transform: TILT, opacity: 1, offset: .60 }, { transform: TILT, opacity: 1 }], o);
  // 자리에 닿는 순간 날던 카드를 책장에 놓인 카드로 바꾼다. 책의 기울기에 꼭 맞는다
  fly.animate([{ opacity: 1 }, { opacity: 1, offset: .735 }, { opacity: 0, offset: .75 }, { opacity: 0 }], o);
  slot.firstElementChild.animate([{ opacity: 0 }, { opacity: 0, offset: .725 }, { opacity: 1, offset: .735 }, { opacity: 1 }], o);
  slot.classList.add('hit');
}
export function skip(quiet) { if (box.hidden) return; clearTimeout(timer); box.hidden = true; box.innerHTML = ''; const f = then; then = null; if (quiet !== true) f?.(); }
