// 시전의 시작과 끝을 찾는다. 지팡이 끝이 잠깐 멈추면 시작, 다시 멈추면 끝.
// 좌표 단위: 무대의 짧은 변을 1로 본 값.
const HOLD = 420, END = 620, R = 0.028, MOVE = 0.05, LOST = 700, MAX = 9000;
const len = p => p.reduce((s, q, i) => i ? s + Math.hypot(q.x - p[i - 1].x, q.y - p[i - 1].y) : 0, 0);

export class Caster {
  constructor(cb) { this.cb = cb; this.gate = null; this.reset(); }
  reset() { this.state = 'idle'; this.pts = []; this.buf = []; this.hold = 0; this.block = 0; }
  // 결과를 보여 주는 동안 새 시전을 막는다
  pause(now, ms) { this.reset(); this.state = 'pause'; this.block = now + ms; }
  // 자리를 옮긴 것뿐이면 멈춘 그 자리에서 바로 다시 시작할 수 있게 한다
  rearm(p, now) { this.reset(); this.state = 'armed'; this.hold = 1; this.at = { x: p.x, y: p.y }; this.buf = [{ x: p.x, y: p.y, t: now }]; this.seen = now; }
  #still(now, ms) {
    const b = this.buf; if (!b.length || now - b[0].t < ms) return false;
    const w = b.filter(q => now - q.t <= ms), c = w[w.length - 1];
    return w.length > 3 && w.every(q => Math.hypot(q.x - c.x, q.y - c.y) < R);
  }
  feed(p, now) {
    if (this.state === 'pause') { if (now < this.block) return; this.state = 'idle'; this.buf = []; }
    if (!p) {
      if (this.state === 'cast' && now - this.seen > LOST) this.#finish();
      else if (this.state !== 'cast' && now - (this.seen || 0) > 300) { this.state = 'idle'; this.buf = []; this.hold = 0; }
      return;
    }
    this.seen = now; const q = { x: p.x, y: p.y, t: now };
    this.buf.push(q); while (this.buf.length && now - this.buf[0].t > 900) this.buf.shift();
    if (this.state === 'idle') {
      const g = this.gate, inside = !g || Math.hypot(p.x - g.x, p.y - g.y) < g.r;
      if (!inside) { this.hold = 0; this.buf = []; return; }
      const a = this.buf[0], c = q; let t = 0;
      for (let i = this.buf.length - 1; i >= 0 && Math.hypot(this.buf[i].x - c.x, this.buf[i].y - c.y) < R; i--) t = now - this.buf[i].t;
      this.hold = Math.min(1, t / HOLD);
      if (this.hold >= 1) { this.state = 'armed'; this.at = q; this.cb.armed?.(); }
    } else if (this.state === 'armed') {
      this.hold = 1;
      if (Math.hypot(p.x - this.at.x, p.y - this.at.y) > MOVE) {
        // 멈춘 자리에서 떠나는 순간부터 기록한다
        let i = this.buf.length - 1; while (i > 0 && Math.hypot(this.buf[i].x - this.at.x, this.buf[i].y - this.at.y) > R * .6) i--;
        this.pts = this.buf.slice(i); this.t0 = now; this.state = 'cast'; this.cb.start?.();
      } else { this.at.x += (p.x - this.at.x) * .05; this.at.y += (p.y - this.at.y) * .05; }
    } else if (this.state === 'cast') {
      this.pts.push(q);
      if (now - this.t0 > MAX || (now - this.t0 > 700 && this.#still(now, END) && len(this.pts) > 0.18)) this.#finish();
    }
  }
  #finish() {
    const p = this.pts.slice(), e = p[p.length - 1];
    while (p.length > 6 && Math.hypot(p[p.length - 2].x - e.x, p[p.length - 2].y - e.y) < R * .5) p.pop();
    this.reset(); this.state = 'pause'; this.block = Infinity; this.cb.end?.(p);
  }
}
