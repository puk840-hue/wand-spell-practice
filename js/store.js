// 기록은 이 브라우저(localStorage)에만 남는다. 값이 깨졌거나 종류가 다르면 없는 것으로 본다. 저장할 수 없는 브라우저에서는 창을 닫을 때까지만 기억한다
const K = 'spell-practice:', mem = {}, alike = (v, d) => d === null || d === undefined || (typeof v === typeof d && Array.isArray(v) === Array.isArray(d));
const count = () => { try { return +localStorage.getItem(K + 'rev') || 0; } catch { return 0; } }; let rev = count();          // 지금까지 저장한 횟수. 두 창을 함께 열어 두었는지 가려내는 데 쓴다
export const store = {
  get(k, d) { let v = null; try { v = JSON.parse(localStorage.getItem(K + k)); } catch {} return v !== null && alike(v, d) ? v : mem[k] ?? d; },
  set(k, v) { mem[k] = v; try { localStorage.setItem(K + k, JSON.stringify(v)); const n = count(); localStorage.setItem(K + 'rev', n + 1); if (n === rev) rev = n + 1; } catch {} },
};
export const stale = () => count() !== rev;          // 이 창을 연 뒤에 다른 창에서 기록을 바꿨는지
