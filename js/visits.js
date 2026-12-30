// 방문자 수: 첫 화면 맨 아래에 작게 적는다. 브라우저마다 하루에 한 번만 세고, 서버에는 숫자만 남는다
import { store } from './store.js';

const AT = 'https://wandraw-visits.puk840.workers.dev/', HOME = ['wandraw-beta.vercel.app', 'puk840-hue.github.io'];          // 세는 서버의 주소와 이 앱이 열리는 주소들. 다른 곳에서 열면 아무것도 보내지 않는다
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);          // 한국 날짜
export const visits = { ok: false, today: 0, total: 0 };

export async function visit(at = AT) {
  if (!at || !HOME.includes(location.hostname)) return false; const d = day(), first = store.get('visit', '') !== d, stop = new AbortController(), late = setTimeout(() => stop.abort(), 8000);
  try {
    const r = await fetch(at, { method: first ? 'POST' : 'GET', signal: stop.signal }), n = r.ok ? await r.json() : null; if (!(n?.total >= 0 && n.today >= 0)) return false;
    Object.assign(visits, { ok: true, today: n.today, total: n.total }); if (first) store.set('visit', d); return true;
  } catch { return false; } finally { clearTimeout(late); }
}
