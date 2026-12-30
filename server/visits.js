// 방문자 수를 세는 작은 서버. 숫자만 저장하고 주소나 기기 정보는 남기지 않는다
//   GET  /  지금 숫자만 읽기      POST /  하나 세고 읽기      답: {"today":3,"total":120}
import { DurableObject } from 'cloudflare:workers';

const HOME = ['https://wandraw-beta.vercel.app', 'https://puk840-hue.github.io'];          // 이 앱에서 온 요청만 센다
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);          // 한국 날짜

export class Visits extends DurableObject {
  async read(add) {
    const s = (await this.ctx.storage.get('n')) || { total: 0, day: '', today: 0 }, d = day();
    if (s.day !== d) { s.day = d; s.today = 0; }
    if (add) { s.today++; s.total++; await this.ctx.storage.put('n', s); }
    return { today: s.today, total: s.total };
  }
}

export default {
  async fetch(req, env) {
    const from = req.headers.get('Origin') || '', ok = HOME.includes(from), head = { 'Access-Control-Allow-Origin': ok ? from : HOME[0], 'Access-Control-Allow-Methods': 'GET, POST', Vary: 'Origin', 'Cache-Control': 'no-store' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (new URL(req.url).pathname !== '/' || !['GET', 'POST'].includes(req.method)) return new Response('', { status: 404, headers: head });
    const n = await env.VISITS.get(env.VISITS.idFromName('all')).read(req.method === 'POST' && ok);
    return Response.json(n, { headers: head });
  },
};
