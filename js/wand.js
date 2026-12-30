// 내 지팡이: 고를 수 있는 부품(값은 색)과 완성된 지팡이 여섯 자루. 이름은 lang/*.js의 wand에 있고, 모양은 arm3d.js가 부품대로 깎아 만든다
import { store } from './store.js';
export const PARTS = {
  wood: { walnut: ['#a8703f', '#7a4a28', '#4a2a16'], oak: ['#d6a566', '#ab773e', '#6f4a24'], cherry: ['#c4654a', '#8f3b2a', '#571f18'], ebony: ['#5d5450', '#332c2a', '#171312'], birch: ['#f6ead0', '#dcc79c', '#a58c62'], moss: ['#93a56c', '#647a46', '#3b4b2a'] },
  body: { straight: [], curve: [], knot: [], twist: [] },
  grip: { plain: [], ring: [], wrap: [], orb: [] },
  metal: { gold: ['#ffe9a3', '#d9a83d', '#8a621a'], silver: ['#ffffff', '#b9c6cf', '#6c7a85'], copper: ['#ffc9a0', '#c97845', '#7d4322'], iron: ['#8b949a', '#474f55', '#1f2427'] },
  glow: { white: ['217,247,255'], gold: ['255,214,110'], ember: ['255,130,80'], leaf: ['140,245,170'], blue: ['110,185,255'], violet: ['205,155,255'] },
  sleeve: { red: ['#b3263a'], green: ['#1f7a4d'], blue: ['#2f5fa8'], yellow: ['#e0a92e'], gray: ['#a9b6bd'] },
  skin: { a: ['#ffe1c8', '#f3c3a0', '#c98a66'], b: ['#f2c39a', '#dba077', '#a66a48'], c: ['#b87d57', '#93603f', '#5f3a24'], d: ['#80563d', '#5f3d2a', '#382116'] },
  hand: { right: [], left: [] },
};
export const PRESETS = [
  { wood: 'walnut', body: 'straight', grip: 'wrap', metal: 'gold', glow: 'white' },
  { wood: 'birch', body: 'straight', grip: 'ring', metal: 'silver', glow: 'blue' },
  { wood: 'cherry', body: 'twist', grip: 'ring', metal: 'gold', glow: 'ember' },
  { wood: 'ebony', body: 'curve', grip: 'orb', metal: 'silver', glow: 'violet' },
  { wood: 'oak', body: 'knot', grip: 'plain', metal: 'copper', glow: 'gold' },
  { wood: 'moss', body: 'twist', grip: 'orb', metal: 'copper', glow: 'leaf' },
];
export const my = { ...PRESETS[0], sleeve: 'red', skin: 'a', hand: 'right', ...store.get('wand', {}) };
for (const k in PARTS) if (!PARTS[k][my[k]]) my[k] = Object.keys(PARTS[k])[0];
export const setWand = o => { for (const k in PARTS) if (o[k]) my[k] = o[k]; store.set('wand', my); };
export const get = (w, k) => PARTS[k][w[k]];
export const same = p => ['wood', 'body', 'grip', 'metal', 'glow'].every(k => p[k] === my[k]);
