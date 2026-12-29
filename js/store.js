const K = 'spell-practice:', mem = {};
export const store = {
  get(k, d) { try { const v = localStorage.getItem(K + k); return v ? JSON.parse(v) : mem[k] ?? d; } catch { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(K + k, JSON.stringify(v)); } catch {} },
};
