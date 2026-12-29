// 내 지팡이: 고를 수 있는 부품과 완성된 지팡이 여섯 자루. 모양은 arm3d.js가 부품대로 깎아 만든다
import { store } from './store.js';
export const PARTS = {
  wood: { kr: '나무', list: { walnut: ['호두나무', '#a8703f', '#7a4a28', '#4a2a16'], oak: ['참나무', '#d6a566', '#ab773e', '#6f4a24'], cherry: ['벚나무', '#c4654a', '#8f3b2a', '#571f18'], ebony: ['흑단', '#5d5450', '#332c2a', '#171312'], birch: ['자작나무', '#f6ead0', '#dcc79c', '#a58c62'], moss: ['이끼나무', '#93a56c', '#647a46', '#3b4b2a'] } },
  body: { kr: '몸통', list: { straight: ['곧은'], curve: ['휘어진'], knot: ['마디진'], twist: ['꼬인'] } },
  grip: { kr: '손잡이', list: { plain: ['민무늬'], ring: ['금속 고리'], wrap: ['가죽 감기'], orb: ['구슬 장식'] } },
  metal: { kr: '장식', list: { gold: ['금', '#ffe9a3', '#d9a83d', '#8a621a'], silver: ['은', '#ffffff', '#b9c6cf', '#6c7a85'], copper: ['구리', '#ffc9a0', '#c97845', '#7d4322'], iron: ['검은 쇠', '#8b949a', '#474f55', '#1f2427'] } },
  glow: { kr: '불빛', list: { white: ['흰빛', '217,247,255'], gold: ['금빛', '255,214,110'], ember: ['불씨', '255,130,80'], leaf: ['초록', '140,245,170'], blue: ['파랑', '110,185,255'], violet: ['보라', '205,155,255'] } },
  sleeve: { kr: '소매', list: { red: ['빨강', '#b3263a'], green: ['초록', '#1f7a4d'], blue: ['파랑', '#2f5fa8'], yellow: ['노랑', '#e0a92e'], gray: ['은회색', '#a9b6bd'] } },
  skin: { kr: '손', list: { a: ['밝은', '#ffe1c8', '#f3c3a0', '#c98a66'], b: ['중간', '#f2c39a', '#dba077', '#a66a48'], c: ['짙은', '#b87d57', '#93603f', '#5f3a24'], d: ['아주 짙은', '#80563d', '#5f3d2a', '#382116'] } },
  hand: { kr: '드는 손', list: { right: ['오른손'], left: ['왼손'] } },
};
export const PRESETS = [
  { kr: '학자', wood: 'walnut', body: 'straight', grip: 'wrap', metal: 'gold', glow: 'white' },
  { kr: '달빛', wood: 'birch', body: 'straight', grip: 'ring', metal: 'silver', glow: 'blue' },
  { kr: '불씨', wood: 'cherry', body: 'twist', grip: 'ring', metal: 'gold', glow: 'ember' },
  { kr: '밤하늘', wood: 'ebony', body: 'curve', grip: 'orb', metal: 'silver', glow: 'violet' },
  { kr: '숲지기', wood: 'oak', body: 'knot', grip: 'plain', metal: 'copper', glow: 'gold' },
  { kr: '덩굴', wood: 'moss', body: 'twist', grip: 'orb', metal: 'copper', glow: 'leaf' },
];
const { kr: _, ...first } = PRESETS[0];
export const my = { ...first, sleeve: 'red', skin: 'a', hand: 'right', ...store.get('wand', {}) };
for (const k in PARTS) if (!PARTS[k].list[my[k]]) my[k] = Object.keys(PARTS[k].list)[0];
export const setWand = o => { for (const k in PARTS) if (o[k]) my[k] = o[k]; store.set('wand', my); };
export const get = (w, k) => PARTS[k].list[w[k]];
export const same = p => ['wood', 'body', 'grip', 'metal', 'glow'].every(k => p[k] === my[k]);
