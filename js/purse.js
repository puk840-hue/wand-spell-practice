// 지갑: 퀴즈에서 번 돈. 은화 17시클이 금화 1갈레온이다. 저장할 때는 모두 시클로 센다
import { store } from './store.js';

export const RATE = 17;
const was = store.get('purse', null); let cash = Number.isFinite(was) ? Math.max(0, Math.round(was)) : null;
export const fresh = () => cash === null, have = () => cash || 0;
export const coins = n => ({ g: Math.floor(n / RATE), s: n % RATE });
export const put = n => { cash = Math.max(0, Math.round(n)); store.set('purse', cash); };
export const earn = n => put(have() + n), enough = n => have() >= n;
export function pay(n) { if (!enough(n)) return false; put(have() - n); return true; }
