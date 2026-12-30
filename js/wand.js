// 내 지팡이: 고를 수 있는 부품(값은 색)과 완성된 지팡이. 이름은 lang/*.js의 wand에 있고, 모양은 arm3d.js가 부품대로 깎아 만든다
// 부품마다 앞의 세 개는 처음부터 쓸 수 있고, 그 뒤의 것은 갈레온으로 연다. 살색과 드는 손은 언제나 자유롭게 고른다
import { store } from './store.js';
export const PARTS = {
  wood: { walnut: ['#a8703f', '#7a4a28', '#4a2a16'], birch: ['#f6ead0', '#dcc79c', '#a58c62'], cherry: ['#c4654a', '#8f3b2a', '#571f18'], oak: ['#d6a566', '#ab773e', '#6f4a24'], moss: ['#93a56c', '#647a46', '#3b4b2a'], ebony: ['#5d5450', '#332c2a', '#171312'], yew: ['#e08a4a', '#b0562a', '#6b2c14'], elder: ['#a39a86', '#6f6656', '#3d372c'], obsidian: ['#7d8896', '#20242b', '#07080a'], crystal: ['#ffffff', '#bfe0ee', '#6f9fb8'] },
  body: { straight: [], twist: [], curve: [], knot: [], turned: [], flute: [], braid: [], thorn: [] },
  grip: { wrap: [], ring: [], plain: [], orb: [], moon: [], snake: [], shard: [] },
  metal: { gold: ['#ffe9a3', '#d9a83d', '#8a621a'], silver: ['#ffffff', '#b9c6cf', '#6c7a85'], copper: ['#ffc9a0', '#c97845', '#7d4322'], iron: ['#8b949a', '#474f55', '#1f2427'], rose: ['#ffdcd0', '#dc9584', '#8c4d44'], verdigris: ['#b5e6d2', '#57a08a', '#24574a'], steel: ['#b9d2ff', '#4f73b8', '#1c2f5c'] },
  glow: { white: ['217,247,255'], blue: ['110,185,255'], ember: ['255,130,80'], gold: ['255,214,110'], leaf: ['140,245,170'], violet: ['205,155,255'], rose: ['255,150,205'], ruby: ['255,70,70'], rainbow: ['255,236,214'] },
  trail: { line: [], dust: [], flame: [], ribbon: [], bubble: [], snow: [], petal: [], star: [] },
  sleeve: { red: ['#b3263a'], green: ['#1f7a4d'], blue: ['#2f5fa8'], yellow: ['#e0a92e'], gray: ['#a9b6bd'], violet: ['#7a3fa8'], teal: ['#1f8a8f'], orange: ['#d8692a'] },
  robe: { black: ['#1b2026'], navy: ['#1a2648'], wine: ['#40141e'], forest: ['#1b3626'], gray: ['#4a4f55'], plum: ['#38204a'], brown: ['#402a1a'], cream: ['#b9ab8c'] },
  skin: { a: ['#ffe1c8', '#f3c3a0', '#c98a66'], b: ['#f2c39a', '#dba077', '#a66a48'], c: ['#b87d57', '#93603f', '#5f3a24'], d: ['#80563d', '#5f3d2a', '#382116'] },
  hand: { right: [], left: [] },
};
export const KEYS = ['wood', 'body', 'grip', 'metal', 'glow'], FREE = 3;          // 지팡이의 모양을 정하는 부품, 처음부터 쓸 수 있는 개수
const COST = { wood: [1, 1, 2, 2, 2, 3, 3], body: [1, 1, 2, 2, 3], grip: [1, 2, 2, 3], metal: [1, 1, 2, 2], glow: [1, 1, 1, 1, 2, 3], trail: [1, 1, 2, 2, 3], sleeve: [1, 1, 1, 1, 1], robe: [1, 1, 1, 1, 2] };          // 네 번째부터의 값(갈레온)
export const PRESETS = [
  { wood: 'walnut', body: 'straight', grip: 'wrap', metal: 'gold', glow: 'white' },
  { wood: 'birch', body: 'straight', grip: 'ring', metal: 'silver', glow: 'blue' },
  { wood: 'cherry', body: 'twist', grip: 'ring', metal: 'gold', glow: 'ember' },
  { wood: 'oak', body: 'knot', grip: 'plain', metal: 'copper', glow: 'gold' },
  { wood: 'ebony', body: 'curve', grip: 'orb', metal: 'silver', glow: 'violet' },
  { wood: 'moss', body: 'twist', grip: 'orb', metal: 'copper', glow: 'leaf' },
  { wood: 'yew', body: 'turned', grip: 'moon', metal: 'rose', glow: 'rose' },
  { wood: 'elder', body: 'thorn', grip: 'plain', metal: 'iron', glow: 'ruby' },
  { wood: 'birch', body: 'flute', grip: 'moon', metal: 'steel', glow: 'blue' },
  { wood: 'moss', body: 'braid', grip: 'snake', metal: 'verdigris', glow: 'leaf' },
  { wood: 'obsidian', body: 'turned', grip: 'snake', metal: 'silver', glow: 'violet' },
  { wood: 'crystal', body: 'flute', grip: 'shard', metal: 'gold', glow: 'rainbow' },
];
const FIRST = { ...PRESETS[0], trail: 'line', sleeve: 'red', robe: 'black', skin: 'a', hand: 'right' }, was = store.get('wand', null);
export const my = { ...FIRST, ...was };          // 화면에 보이는 지팡이. 잠긴 부품도 끼워 볼 수 있다
for (const k in PARTS) if (!PARTS[k][my[k]]) my[k] = Object.keys(PARTS[k])[0];
const names = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, Object.keys(v)])), open = store.get('parts', null) || {};
export const cost = (k, v) => COST[k]?.[names[k].indexOf(v) - FREE] || 0, opened = (k, v) => !cost(k, v) || !!open[`${k}:${v}`];
if (!store.get('parts', null)) { for (const k in PARTS) if (cost(k, my[k])) open[`${k}:${my[k]}`] = 1; store.set('parts', open); }          // 잠금이 생기기 전에 쓰던 부품은 그대로 쓸 수 있다
export const parts = () => open;
export function unlock(list) { for (const q of list) if (/^[a-z]+:[a-z]+$/.test(q) && cost(...q.split(':'))) open[q] = 1; store.set('parts', open); }
// 끼워 본 것 가운데 아직 열지 않은 부품과 그 값
export const lack = (w = my) => Object.keys(COST).filter(k => w[k] && !opened(k, w[k])).map(k => `${k}:${w[k]}`), price = L => L.reduce((n, q) => n + cost(...q.split(':')), 0);
const kept = { ...my }; for (const k in PARTS) if (!opened(k, kept[k])) kept[k] = FIRST[k];
// 잠긴 부품은 끼워 보기만 하고 저장하지 않는다. 화면을 떠나면(settle) 원래 부품으로 돌아온다
export function setWand(o) { for (const k in PARTS) if (PARTS[k][o[k]]) { my[k] = o[k]; if (opened(k, o[k])) kept[k] = o[k]; } store.set('wand', kept); }
export const settle = () => { Object.assign(my, kept); };
settle();
// 기록을 지우면 처음 부품만 남는다
export function forget() { for (const q in open) delete open[q]; store.set('parts', open); for (const k in PARTS) if (!opened(k, kept[k])) kept[k] = FIRST[k]; store.set('wand', kept); settle(); }
export const get = (w, k) => PARTS[k][w[k]] || [];
export const same = p => KEYS.every(k => p[k] === my[k]);
