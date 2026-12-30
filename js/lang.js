// 언어 고르기. t는 지금 언어의 글이고 언어를 바꾸면 함께 바뀐다(다른 파일은 t를 부를 때마다 읽는다)
import ko from './lang/ko.js';
import en from './lang/en.js';
import { dress } from './spells.js';
import { store } from './store.js';
export const PACKS = { ko, en };
const wish = () => (navigator.languages || [navigator.language || '']).some(l => /^ko/i.test(l)) ? 'ko' : 'en';
export const chosen = () => Object.hasOwn(PACKS, store.get('lang'));                 // 고른 적이 있는지
export let lang = chosen() ? store.get('lang') : wish(), t = PACKS[lang];
export function setLang(l, keep = true) {
  lang = l; t = PACKS[l]; if (keep) store.set('lang', l);
  document.documentElement.lang = l; document.title = `${t.title} · ${t.sub}`; for (const [k, v] of [['description', t.about], ['apple-mobile-web-app-title', t.title]]) document.querySelector(`meta[name=${k}]`)?.setAttribute('content', v);
  dress(t.spells);
}
const WRITTEN = ['title', 'letter_ink'];                                // 글씨가 들어 있어 언어마다 파일이 따로 있는 그림
export const art = name => lang !== 'ko' && WRITTEN.includes(name) ? `${name}_${lang}` : name;
setLang(lang, false);
