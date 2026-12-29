// 말한 주문 확인. 브라우저 음성 인식(한국어)이 받아 적은 글자를 자모 단위로 비교한다.
import { SPELLS, byId } from './spells.js';
import { store } from './store.js';
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
export function jamo(s) {
  let o = '';
  for (const c of s.toLowerCase().replace(/[^가-힣a-z]/g, '')) {
    const n = c.charCodeAt(0) - 0xac00;
    if (n < 0) { o += c; continue; }
    const cho = CHO[Math.floor(n / 588)];
    o += (cho === 'ㅇ' ? '' : cho) + JUNG[Math.floor(n % 588 / 28)] + JONG[n % 28];
  }
  return o;
}
const NEAR = ['ㄱㄲㅋ', 'ㄷㄸㅌ', 'ㅂㅃㅍ', 'ㅅㅆㅈㅊ', 'ㅐㅔㅖㅒ', 'ㅓㅗㅜㅡ', 'ㅏㅓ', 'ㅜㅠ', 'ㅗㅛ', 'ㄴㅁㅇ', 'ㅣㅟㅢ'];
const cost = (a, b) => a === b ? 0 : NEAR.some(g => g.includes(a) && g.includes(b)) ? 0.4 : 1;
// 들린 말 어딘가에 주문이 들어 있으면 된다(앞뒤 군말은 벌점 없음)
function sim(heard, want) {
  const m = want.length; if (!m || !heard.length) return 0;
  let p = new Array(heard.length + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    const c = [i];
    for (let j = 1; j <= heard.length; j++) c[j] = Math.min(p[j - 1] + cost(want[i - 1], heard[j - 1]), p[j] + 1, c[j - 1] + 1);
    p = c;
  }
  return 1 - Math.min(...p) / m;
}
export const NEED = 0.66;
export function scoreSpell(text, id) {
  const h = jamo(text), learned = store.get('alias', {})[id] || [];
  return Math.max(...byId[id].say.concat(learned).map(w => sim(h, jamo(w))));
}
export function matchVoice(texts, id) {
  let top = { id: null, s: 0 }, mine = 0;
  for (const t of texts) for (const s of SPELLS) {
    const v = scoreSpell(t, s.id);
    if (s.id === id) mine = Math.max(mine, v);
    if (v > top.s) top = { id: s.id, s: v };
  }
  return { ok: mine >= NEED && mine >= top.s - 0.06, mine, best: top.s >= NEED ? top.id : null };
}
export function learn(text, id) {
  const a = store.get('alias', {}); (a[id] ||= []).push(text); a[id] = [...new Set(a[id])].slice(-6); store.set('alias', a);
}

export class Voice {
  constructor() { this.on = false; this.texts = []; this.error = ''; this.onheard = () => {}; }
  static get supported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  start() {
    if (this.on || !Voice.supported) return;
    this.on = true; this.fails = 0; this.#open();
  }
  stop() { this.on = false; try { this.r?.abort(); } catch {} }
  // 새 시전을 시작할 때 이전에 들은 말을 버린다
  mark() { this.skip = this.live || ''; this.texts = []; }
  reset() { this.texts = []; this.skip = ''; this.live = ''; try { this.r?.abort(); } catch {} }
  #open() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, r = this.r = new R();
    Object.assign(r, { lang: 'ko-KR', continuous: true, interimResults: true, maxAlternatives: 5 });
    r.onresult = e => {
      if (r !== this.r) return;
      this.fails = 0;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const q = e.results[i];
        for (let k = 0; k < q.length; k++) {
          let t = q[k].transcript.trim();
          if (k === 0) this.live = q.isFinal ? '' : t;
          if (this.skip && t.startsWith(this.skip)) t = t.slice(this.skip.length).trim();
          if (t && !this.texts.includes(t)) this.texts.push(t);
        }
        if (q.isFinal) this.skip = '';
      }
      if (this.texts.length) this.onheard(this.texts[this.texts.length - 1]);
    };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.on = false; this.error = '마이크 사용이 막혀 있어요.'; this.onfail?.(this.error); }
      else if (e.error === 'network' || e.error === 'audio-capture' || e.error === 'language-not-supported') {
        if (++this.fails > 3) { this.on = false; this.error = '이 브라우저에서는 음성 인식이 되지 않아요.'; this.onfail?.(this.error); }
      }
    };
    r.onend = () => { if (this.on && r === this.r) setTimeout(() => this.on && r === this.r && this.#open(), 150); };
    try { r.start(); } catch {}
  }
}
