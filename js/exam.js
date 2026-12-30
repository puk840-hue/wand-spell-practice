// 학년 시험: 한 학년의 미션을 모두 풀면 볼 수 있다. 그 학년과 지난 학년의 주문을 섞어 다섯 문제를 힌트 없이 낸다. 문제의 글은 lang/*.js의 tasks에 있다
import { SPELLS, ofYear } from './spells.js';
import { clash } from './bank.js';
import { has } from './state.js';

export const TEST = 5;          // 문제 수
// 그 상황을 똑같이 해결하므로 정답으로 받아 주는 다른 주문
const ALSO = { protego: ['salviohexia'], salviohexia: ['protego'], scourgify: ['tergeo'], tergeo: ['scourgify'], wingardium: ['locomotor'], locomotor: ['wingardium'], reducto: ['bombarda'], bombarda: ['reducto'], cistem: ['alohomora'], revelio: ['specialis'], specialis: ['revelio'], meteolojinx: ['finite'], mimblewimble: ['silencio'] };
// 정답은 아니지만 될 것도 같아서, 초급의 틀린 보기로 내지 않는 주문
const NEAR = { accio: ['wingardium', 'locomotor'], expelliarmus: ['accio'], arresto: ['wingardium', 'locomotor'], descendo: ['accio', 'locomotor', 'wingardium'], ascendio: ['wingardium', 'locomotor'], reparo: ['reparifarge'], reparifarge: ['finite', 'reparo'], finite: ['meteolojinx', 'reparifarge'], metelojinx: ['ventus', 'aguamenti'], ebublio: ['arresto', 'stupefy'], patronum: ['protego', 'salviohexia'], incendio: ['lumos'], alohomora: ['cistem', 'bombarda', 'reducto'], flipendo: ['stupefy', 'expelliarmus'] };
const mixUp = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

export function deal(y) {
  const own = mixUp(ofYear(y)), old = mixUp(SPELLS.filter(s => s.year && s.year < y && has(s.id))).slice(0, 2);
  return mixUp([...own.slice(0, TEST - old.length), ...old]).map(s => {
    const more = ALSO[s.id] || [], no = [...more, ...NEAR[s.id] || []], bad = mixUp(SPELLS.filter(b => b.year && has(b.id) && !no.includes(b.id) && !clash(s, b))).slice(0, 3);
    return { id: s.id, ans: [s.id, ...more.filter(has)], opts: mixUp([s, ...bad]).map(b => b.id), pick: null, ok: false };
  });
}
