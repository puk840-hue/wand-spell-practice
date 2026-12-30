// 말한 주문 확인. 브라우저 음성 인식이 받아 적은 글자를 소리 나는 대로 풀어 견준다. 한국어는 낱자로, 영어는 읽는 소리로 푼다.
import { PLAY, byId } from './spells.js';
import { store } from './store.js';
import { lang, t as text } from './lang.js';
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
// 영어 철자를 거친 소리로 바꾼다. 음성 인식은 주문을 비슷한 낱말로 받아 적으므로(Accio를 “a key oh”로) 철자가 아니라 소리를 견주어야 한다
// 닿소리는 소문자와 S(sh) C(ch) J(j) T(th), 홀소리는 I(ee) E(e) A(a, 짧은 o) O(oh) U(oo)
const DIGIT = ['oh', 'one', 'to', 'three', 'for', 'five', 'six', 'seven', 'ate', 'nine'];
const RULE = [[/[^a-z ]/g, ''], [/ce(s?)\b/g, 's$1'], [/([^g])ge(s?)\b/g, '$1j$2'], [/\b(\w+?)(ed|es|e)\b/g, (m, a, b) => a.length < 2 || /[lr]$/.test(a) && b === 'es' ? m : b === 'e' ? (/[aeiouy]/.test(a) ? a : a + 'i') : b === 'ed' ? a + 'd' : a + 's'],
  [/\bkn|\bgn/g, 'n'], [/\bwr/g, 'r'], [/mb\b/g, 'm'], [/([aeiou])gh(?=t|\b| )/g, '$1'], [/ph/g, 'f'], [/tch|ch/g, 'C'], [/sh|[tscx]i(?=on|a|ous)/g, 'S'], [/th/g, 'T'], [/dge?/g, m => m === 'dge' ? 'J' : m === 'dg' ? 'J' : m], [/ck|cq|qu?/g, m => m[0] === 'q' ? (m === 'qu' ? 'kw' : 'k') : 'k'],
  [/x/g, 'ks'], [/cc(?=[iey])/g, 'k'], [/c(?=[iey])/g, 's'], [/c/g, 'k'], [/g(?=[iey])/g, 'J'], [/j/g, 'J'], [/wh/g, 'w'], [/z/g, 's'],
  [/igh|\b(i|my|by|fly|eye)\b/g, 'AI'], [/ee|ea|ie|ei|ey\b|y\b/g, 'I'], [/oo|ou|ew|ue|ui|eu/g, 'U'], [/oa|ow|oe/g, 'O'], [/ai|ay|ey/g, 'E'], [/au|aw/g, 'A'], [/([aeiou])h(?![aeiou])/g, '$1'], [/h/g, ''],
  [/a/g, 'A'], [/e/g, 'E'], [/i|y/g, 'I'], [/o/g, 'O'], [/u/g, 'U'], [/ /g, ''], [/(.)\1+/g, '$1']];
export const sounds = s => RULE.reduce((w, [a, b]) => w.replace(a, b), s.toLowerCase().replace(/\.(?=\w)/g, ' point ').replace(/\d/g, d => ` ${DIGIT[d]} `).replace(/[-’']/g, ' '));
const say = s => lang === 'ko' ? jamo(s) : sounds(s);
const NEAR = { ko: ['ㄱㄲㅋ', 'ㄷㄸㅌ', 'ㅂㅃㅍ', 'ㅅㅆㅈㅊ', 'ㅐㅔㅖㅒ', 'ㅓㅗㅜㅡ', 'ㅏㅓ', 'ㅜㅠ', 'ㅗㅛ', 'ㄴㅁㅇ', 'ㅣㅟㅢ'], en: ['kg', 'tdT', 'pb', 'fv', 'sSCJ', 'mn', 'lr', 'wUv', 'IEA', 'AOU', 'yI'] };
const cost = (a, b) => a === b ? 0 : NEAR[lang].some(g => g.includes(a) && g.includes(b)) ? 0.4 : 1;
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
export const NEED = .66, SURE = .78;          // NEED: 하려던 주문이면 이만큼만 비슷해도 받아 준다. SURE: 다른 주문을 말했다고 하려면 더 또렷해야 한다
const ALIAS = () => lang === 'ko' ? 'alias' : 'alias:' + lang, name = id => say(byId[id].title);
// ‘스페시알리스 레벨리오’에는 ‘레벨리오’가, ‘페스티스 인센디움’에는 ‘인센디오’와 거의 같은 소리가 들어 있다
export const holds = (long, short) => name(long).length > name(short).length + 3 && sim(name(long), name(short)) >= .9;
export function scoreSpell(text, id) {
  const h = say(text), learned = store.get(ALIAS(), {})[id] || [];
  return Math.max(...byId[id].say.concat(learned).map(w => sim(h, say(w))));
}
export function matchVoice(texts, id) {
  const S = Object.fromEntries(PLAY.map(s => [s.id, Math.max(0, ...texts.map(t => scoreSpell(t, s.id)))]));
  let top = PLAY.reduce((a, s) => S[s.id] > S[a] ? s.id : a, PLAY[0].id);
  top = PLAY.find(s => S[s.id] > .8 && holds(s.id, top))?.id || top;          // 긴 이름도 거의 다 들렸으면 긴 쪽을 말한 것이다
  const mine = S[id] || 0;
  return { ok: mine >= NEED && (mine >= S[top] - .06 || id === top), mine, best: S[top] >= SURE ? top : null };
}
export function learn(text, id) {
  const a = store.get(ALIAS(), {}); (a[id] ||= []).push(text); a[id] = [...new Set(a[id])].slice(-6); store.set(ALIAS(), a);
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
  // 듣던 것을 끊고 새로 듣는다. 사파리는 다른 소리가 난 뒤에 듣기가 말없이 멈춰 끝났다는 신호조차 오지 않을 때가 있다. 신호가 오지 않으면 그냥 새로 연다
  reset() { const r = this.r; this.texts = []; this.skip = ''; this.live = ''; try { r?.abort(); } catch {} if (this.on) setTimeout(() => this.on && r === this.r && this.#open(), 900); }
  #open() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, r = this.r = new R();
    Object.assign(r, { lang: text.listen, continuous: true, interimResults: true, maxAlternatives: 5 });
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
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.on = false; this.error = 'denied'; this.onfail?.(this.error); }
      else if (e.error === 'network' || e.error === 'audio-capture' || e.error === 'language-not-supported') {
        if (++this.fails > 3) { this.on = false; this.error = 'broken'; this.onfail?.(this.error); }
      }
    };
    r.onend = () => { if (this.on && r === this.r) setTimeout(() => this.on && r === this.r && this.#open(), 150); };
    try { r.start(); } catch { if (++this.fails <= 3) setTimeout(() => this.on && r === this.r && this.#open(), 400); }          // 앞의 듣기가 아직 끝나지 않았을 수 있다
  }
}
