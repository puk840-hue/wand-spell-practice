// 문제은행: 주문책에 실린 주문 179개로 만든 선다형 문제. 한 판에 10문제씩 뽑는다.
// 문제마다 바뀌지 않는 이름(id)이 있어, 푼 문제와 틀린 문제를 기억해 두었다가 다음 판에 쓴다.
import { SPELLS, byId } from './spells.js';
import { ALL, find } from './lore.js';

const any = a => a[Math.floor(Math.random() * a.length)], mixUp = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
// 앞 글자에 받침이 있는지에 따라 알맞은 조사를 붙인다
const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 : 0; };
export const tail = (w, pair) => pair[jong(w) ? 0 : 1], josa = (w, pair) => w + tail(w, pair), ro = w => jong(w) && jong(w) !== 8 ? '으로' : '로';      // 받침에 맞는 조사
const topic = kr => `‘${kr}’${josa(kr, ['은', '는']).slice(kr.length)}`;
const clash = (a, b, more = []) => a === b || b.tags.some(t => a.tags.includes(t) || more.includes(t)) || more.includes('@' + b.cat) || more.includes(b.id);

// 묶음: [이름, 설명, 드는 주문, 들어간다고도 볼 수 있어 오답으로 쓰지 않는 주문, ‘아닌 것’ 문제의 답]
const SETS = [
  ['animal', '대상을 동물로 바꾸는 주문', 'avifors ducklifors draconifors lapifors snufflifors piscifors pullus', 'vermiculus entomorphis avis serpensortia riddikulus slugulus patronum', 'felifors veraverto flintifors strigiforma herbifors'],
  ['size', '물건의 크기를 바꾸는 주문', 'engorgio reducio diminuendo inflatus', 'engorgioskullus densaugeo herbivicus', 'colovaria duro geminio'],
  ['aid', '다치거나 위급한 사람을 돕는 주문', 'episkey vulnera ferula rennervate anapneo', 'brackium mobilicorpus liberacorpus relashio emancipare arresto finite surgito tergeo ascendio protego patronum periculum', 'reparo harmonia impervius'],
  ['fix', '망가진 물건을 고치는 주문', 'reparo oculusreparo harmonia', 'reparifarge brackium finite surgito', 'episkey geminio duro'],
  ['clean', '더러운 것을 닦아 내는 주문', 'scourgify tergeo skurge', 'evanesco evanesce deletrius impervius aguamenti aquaeructo', 'reducio colovaria pack'],
  ['light', '빛을 내는 주문', 'lumos lumosmaxima lumossolem lumosduo', 'vermillious verdimillious vermillioustria periculum flagrate fulgari incendio incendiotria inflamare lacarnum pestis patronum stupefy morsmordre expelliarmus bombarda bombardamaxima confringo expulso avadakedavra priorincantato protego', 'nox sonorus fumos'],
  ['shield', '공격을 막아 주는 방어 주문', 'protego protegototalum protegomaxima protegohorribilis fiantoduri salviohexia', 'caveinimicum repelloinimicum repellomuggletum araniaexumai patronum riddikulus impervius impedimenta immobulus arresto expelliarmus finite', 'stupefy reducto alohomora'],
  ['fire', '불을 일으키는 주문', 'incendio incendiotria inflamare lacarnum pestis', 'flagrante flagrate vermillious verdimillious vermillioustria periculum bombarda bombardamaxima confringo expulso lumos lumosmaxima lumossolem lumosduo partis eyeofrabbit draconifors', 'aguamenti glacius ventus'],
  ['blast', '폭발을 일으키는 주문', 'bombarda bombardamaxima confringo expulso', 'reducto fracto finestra deprimo defodio eyeofrabbit incendio incendiotria inflamare lacarnum pestis vermillious verdimillious vermillioustria periculum', 'levioso impedimenta silencio'],
  ['float', '대상을 공중에 띄우는 주문', 'wingardium levioso mobiliarbus mobilicorpus', 'levicorpus ascendio alarte locomotor piertotum accio carperetractum arresto inflatus ebublio liberacorpus', 'descendo duro orbis'],
  ['reveal', '숨은 것을 드러내는 주문', 'revelio specialis homenum aparecium apparevestigium', 'priorincantato legilimens lumos lumosmaxima lumossolem lumosduo pointme reparifarge finite dissendium', 'obscuro caveinimicum evanesco'],
  ['open', '잠기거나 막힌 것을 여는 주문', 'alohomora cistem dissendium', 'partis bombarda bombardamaxima confringo expulso reducto fracto finestra diffindo emancipare relashio defodio deprimo anapneo', 'colloportus protego petrificus'],
  ['bind', '상대를 묶거나 굳히는 주문', 'petrificus petrificustria incarcerous brachiabindo fulgari locomotormortis', 'immobulus impedimenta colloshoo ebublio stupefy langlock mimblewimble obscuro somnium duro levicorpus arresto glacius glaciusduo carperetractum', 'relashio emancipare rennervate'],
  ['mute', '말을 못 하게 만드는 주문', 'silencio langlock mimblewimble oscausi', 'muffliato quietus petrificus petrificustria stupefy somnium slugulus avadakedavra anapneo', 'sonorus cantis rictusempra'],
  ['curse', '용서받지 못할 저주', 'avadakedavra crucio imperio', '', 'sectumsempra morsmordre pestis'],
  ['undo', '다른 주문의 효과를 풀거나 되돌리는 주문', 'nox quietus finite surgito liberacorpus meteolojinx vipera reparifarge', 'rennervate emancipare relashio deletrius reparo oculusreparo harmonia evanesco evanesce anapneo descendo reducio vulnera alohomora', 'geminio sonorus incendio'],
  ['weather', '바람을 일으키거나 날씨를 바꾸는 주문', 'ventus metelojinx meteolojinx', 'fumos fumosduo nebulus glacius glaciusduo aguamenti aquaeructo lumossolem periculum morsmordre finite', 'incendio defodio avis'],
  ['smoke', '연기나 안개를 피우는 주문', 'fumos fumosduo nebulus', 'incendio incendiotria inflamare lacarnum pestis metelojinx bombarda bombardamaxima confringo expulso eyeofrabbit morsmordre patronum ectomatic', 'ventus lumos glacius'],
  ['summon', '살아 있는 동물을 불러내는 주문', 'avis serpensortia', 'patronum slugulus avifors ducklifors draconifors lapifors snufflifors piscifors pullus vermiculus oppugno accio riddikulus morsmordre', ''],
  ['face', '머리나 얼굴을 우습게 만드는 주문', 'densaugeo melofors anteoculatia engorgioskullus oscausi', 'furnunculus langlock mimblewimble entomorphis mucus mucustria riddikulus slugulus obscuro reparifarge ducklifors', 'tarantallegra locomotormortis colloshoo'],
  ['legs', '다리를 뜻대로 못 쓰게 하는 주문', 'tarantallegra locomotorwibbly locomotormortis colloshoo', 'petrificus petrificustria brachiabindo immobulus impedimenta levicorpus stupefy incarcerous fulgari imperio carperetractum ebublio', 'densaugeo langlock mucus'],
  ['push', '상대를 밀쳐 내거나 넘어뜨리는 주문', 'flipendo flipendomaxima flipendotria everte', 'depulso expulso repelloinimicum stupefy waddiwasi bombarda bombardamaxima confringo expelliarmus alarte levicorpus ventus petrificus reducto oppugno relashio', 'accio incarcerous somnium'],
  ['flop', '외쳤지만 엉뚱한 결과가 나온 주문', 'brackium peskipiksi eyeofrabbit sunshine', '', 'engorgio levicorpus tarantallegra'],
].map(([id, text, a, b, c]) => ({ id, text, in: a.split(' '), near: b.split(' '), out: c ? c.split(' ') : [] }));

// 짝이 되는 주문: [이름, 문제, 답, 오답에서 뺄 꼬리표·주문]
const PAIRS = [
  ['nox', '‘루모스’와 반대되는 일을 하는 주문은?', 'nox', 'undo light'], ['quietus', '‘소노러스’와 반대되는 일을 하는 주문은?', 'quietus', 'hush mute undo sound'],
  ['liberacorpus', '‘레비코르푸스’를 풀 때 쓰는 주문은?', 'liberacorpus', 'undo release lower float'], ['colloportus', '‘알로호모라’와 반대되는 일을 하는 주문은?', 'colloportus', 'unlock shield camp'],
  ['alohomora', '‘콜로포르투스’와 반대되는 일을 하는 주문은?', 'alohomora', 'unlock smash blast undo vanish cut'], ['reducio', '‘엔고르지오’와 반대되는 일을 하는 주문은?', 'reducio', 'shrink undo vanish'],
  ['engorgio', '‘리듀시오’와 반대되는 일을 하는 주문은?', 'engorgio', 'grow undo'], ['rennervate', '‘스투페파이’에 맞아 기절한 사람을 깨우는 주문은?', 'rennervate', 'undo wound'],
  ['vipera', '‘세르펜소르티아’로 불러낸 뱀을 없애는 주문은?', 'vipera', 'snake vanish undo fire burn shield @fight @dark @change'], ['meteolojinx', '‘메텔로징크스’로 일으킨 폭풍우를 멈추는 주문은?', 'meteolojinx', 'undo proof wind storm'],
  ['depulso', '‘아씨오’와 반대되는 일을 하는 주문은?', 'depulso', 'push shoot repel blast wind path'], ['accio', '‘디펄소’와 반대되는 일을 하는 주문은?', 'accio', 'pull'],
  ['descendo', '‘아센디오’와 반대 방향으로 움직이게 하는 주문은?', 'descendo', 'lower sink dig'], ['vulnera', '‘섹툼셈프라’로 생긴 상처를 아물게 하는 주문은?', 'vulnera', 'wound bandage bone undo fix'],
  ['oppugno', '‘아비스’로 불러낸 새 떼를 상대에게 달려들게 하는 주문은?', 'oppugno', 'attack push shoot control move animate'], ['emancipare', '‘인카서러스’에 묶인 사람을 풀어 주는 주문은?', 'emancipare', 'release undo cut unlock smash blast burn fire'],
  ['aguamenti', '‘인센디오’로 붙은 불을 끌 때 알맞은 주문은?', 'aguamenti', 'water ice undo smoke wind storm vanish shield camp path'], ['protego', '‘스투페파이’가 날아올 때 막는 주문은?', 'protego', 'shield camp undo @fight @bind'],
];

export const VOICED = new Set(SPELLS.map(s => s.id));          // 목소리 파일이 있는 주문. 듣고 맞히는 문제에 쓴다
export const useVoices = ids => { for (const i of ids) if (find[i]) VOICED.add(i); bank = null; };
let bank = null;
export function all() {
  if (bank) return bank; const o = [], add = (t, k, s) => o.push({ id: `${t}:${k}`, t, k, s });
  for (const s of ALL) { add('what', s.id, s.id); add('do', s.id, s.id); add('read', s.id, s.id); add('write', s.id, s.id); if (s.sit) add('case', s.id, s.id); if (VOICED.has(s.id)) add('hear', s.id, s.id); }
  for (const s of SPELLS) for (const t of ['move', 'shape', 'order']) add(t, s.id, s.id);
  for (const g of SETS) { for (const id of g.in) add('set', `${g.id}.${id}`, id); for (const id of g.out) add('not', `${g.id}.${id}`, id); }
  for (const [k, , a] of PAIRS) add('pair', k, a);
  return bank = o;
}

/* ---------- 보기 만들기 ---------- */
// 오답은 같은 갈래에서 먼저 고르고, 효과가 비슷해 답이 둘로 보일 수 있는 주문은 뺀다
function others(a, more = [], ok = () => true, n = 3) {
  const out = [], put = L => { for (const s of mixUp(L)) { if (out.length >= n) return; if (!clash(a, s, more) && ok(s) && !out.some(q => q === s || q.effect === s.effect)) out.push(s); } };
  const pool = ALL.filter(s => s !== a); put(pool.filter(s => s.cat === a.cat)); if (out.length === n) out.pop(); put(pool.filter(s => s.cat !== a.cat)); return out;
}
// 이름을 묻는 문제의 오답은 글자가 비슷한 것으로
function alike(a) {
  const w = s => s.name.toLowerCase(), A = w(a), P = (x, y) => { let i = 0; while (i < 6 && x[i] && x[i] === y[i]) i++; return i; }, rev = t => [...t].reverse().join('');
  const score = s => { const B = w(s); return P(A, B) * 1.5 + P(rev(A), rev(B)) - Math.abs(A.length - B.length) * .35 + (A.split(' ').length === B.split(' ').length ? 1.5 : 0) + Math.random() * 1.2; };
  return ALL.filter(s => s !== a && s.kr !== a.kr).map(s => [score(s), s]).sort((p, q) => q[0] - p[0]).slice(0, 3).map(p => p[1]);
}
const line = s => s.steps.join(' → ');
export const TYPE = { what: '효과로 찾기', do: '효과 맞히기', case: '이럴 때는', read: '읽는 법', write: '철자', set: '하나만 고르기', not: '아닌 것 고르기', pair: '짝 주문', move: '동작 보고 맞히기', shape: '동작 그림', order: '동작 순서', hear: '듣고 맞히기' };
// 뽑은 문제를 화면에 낼 모양으로 바꾼다. opts: [{ s: 주문 id, text | rune }], hit: 정답의 자리
export function make(e) {
  const a = find[e.s], g = SETS.find(x => e.k.startsWith(x.id + '.')), q = { id: e.id, t: e.t, s: e.s, wide: false, big: '' }; let bad = [], show = s => ({ text: s.kr });
  switch (e.t) {
    case 'what': q.ask = a.ask; bad = others(a); break;
    case 'do': q.ask = `${topic(a.kr)} 어떤 주문일까요?`; bad = others(a); show = s => ({ text: s.effect }); q.wide = true; break;
    case 'case': q.lead = a.sit.text; q.ask = '어떤 주문을 써야 할까요?'; bad = others(a, a.sit.not); break;
    case 'read': q.big = a.name; q.ask = '이 주문은 어떻게 읽을까요?'; bad = alike(a); break;
    case 'write': q.big = a.kr; q.ask = '이 주문의 알맞은 철자는?'; bad = alike(a); show = s => ({ text: s.name }); break;
    case 'set': q.ask = `다음 가운데 ${josa(g.text, ['은', '는'])}?`; { const no = [...g.in, ...g.near], L = ALL.filter(s => !no.includes(s.id)), hard = g.out.map(i => find[i]); bad = mixUp([...hard, ...mixUp(L.filter(s => !g.out.includes(s.id))).slice(0, 4)]).slice(0, 3); } break;
    case 'not': q.ask = `다음 가운데 ${josa(g.text, ['이', '가'])} 아닌 것은?`; bad = mixUp(g.in).slice(0, 3).map(i => find[i]); break;
    case 'pair': { const p = PAIRS.find(x => x[0] === e.k); q.ask = p[1]; bad = others(a, p[3].split(' '), s => !p[1].includes(`‘${s.kr}’`)); } break;
    case 'move': q.ask = '화면 속 지팡이가 그리는 동작은 어떤 주문일까요?'; bad = mixUp(SPELLS.filter(s => s !== a)).slice(0, 3); break;
    case 'shape': q.ask = `‘${a.kr}’의 동작은 어느 것일까요?`; bad = mixUp(SPELLS.filter(s => s !== a)).slice(0, 3); show = s => ({ rune: s.id }); break;
    case 'order': q.ask = `${topic(a.kr)} 어떤 순서로 휘두를까요?`; bad = mixUp(SPELLS.filter(s => s !== a)).slice(0, 3); show = s => ({ text: line(s) }); q.wide = true; break;
    case 'hear': q.ask = '방금 들은 주문은 어떤 일을 할까요?'; bad = others(a); show = s => ({ text: s.effect }); q.wide = true; break;
  }
  const L = mixUp([a, ...bad]); q.opts = L.map(s => ({ s: s.id, ...show(s) })); q.hit = L.indexOf(a); q.pick = null; return q;
}

/* ---------- 한 판 뽑기 ---------- */
export const ROUND = 10;
const PLAN = [['what', 2], ['do', 1], ['case', 2], ['read write', 1], ['set not', 1], ['move shape order', 1], ['hear', 1], ['pair what case', 1]];
// seen: { 문제 id: 1(맞힘) | 0(틀림) }. 풀지 않은 문제를 먼저 내고, 틀렸던 문제는 세 개까지 다시 낸다. wrong이면 틀린 문제를 앞세운다
export function draw(seen = {}, { wrong = false, mute = false } = {}) {
  const B = all().filter(e => !(mute && e.t === 'hear')), used = new Set(), out = [];
  const take = (L, n) => { for (const e of mixUp(L)) { if (n <= 0 || out.length >= ROUND) return n; if (used.has(e.s)) continue; used.add(e.s); out.push(e); n--; } return n; };
  take(B.filter(e => seen[e.id] === 0), wrong ? ROUND : 3);
  const have = {}; for (const e of out) have[e.t] = (have[e.t] || 0) + 1;
  for (const [ts, n] of PLAN) { let need = n; const T = ts.split(' '); for (const t of T) while (need > 0 && have[t] > 0) { have[t]--; need--; } if (need > 0) { const L = B.filter(e => T.includes(e.t)); need = take(L.filter(e => seen[e.id] === undefined), need); if (need > 0) take(L, need); } }
  take(B.filter(e => seen[e.id] === undefined), ROUND); take(B, ROUND);
  return mixUp(out).map(make);
}
