// 문제은행: 주문책에 실린 주문 179개로 만든 선다형 문제. 한 판에 10문제씩 뽑는다. 문제의 글은 lang/*.js의 bank에 있다.
// 문제마다 바뀌지 않는 이름(id)이 있어, 푼 문제와 틀린 문제를 기억해 두었다가 다음 판에 쓴다.
import { SPELLS, ALL, byId } from './spells.js';
import { twins, gapOf } from './judge.js';
import { lang, t } from './lang.js';

const mixUp = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
export const clash = (a, b, more = []) => a === b || b.tags.some(t => a.tags.includes(t) || more.includes(t)) || more.includes('@' + b.cat) || more.includes(b.id);

// 묶음: [이름(글은 lang/*.js의 bank.sets), 드는 주문, 들어간다고도 볼 수 있어 오답으로 쓰지 않는 주문, ‘아닌 것’ 문제의 답]
const SETS = [
  ['animal', 'avifors ducklifors draconifors lapifors snufflifors piscifors pullus', 'vermiculus entomorphis avis serpensortia riddikulus slugulus patronum', 'felifors veraverto flintifors strigiforma herbifors'],
  ['size', 'engorgio reducio diminuendo inflatus', 'engorgioskullus densaugeo herbivicus', 'colovaria duro geminio'],
  ['aid', 'episkey vulnera ferula rennervate anapneo', 'brackium mobilicorpus liberacorpus relashio emancipare arresto finite surgito tergeo ascendio protego patronum periculum', 'reparo harmonia impervius'],
  ['fix', 'reparo oculusreparo harmonia', 'reparifarge brackium finite surgito', 'episkey geminio duro'],
  ['clean', 'scourgify tergeo skurge', 'evanesco evanesce deletrius impervius aguamenti aquaeructo', 'reducio colovaria pack'],
  ['light', 'lumos lumosmaxima lumossolem lumosduo', 'vermillious verdimillious vermillioustria periculum flagrate fulgari incendio incendiotria inflamare lacarnum pestis patronum stupefy morsmordre expelliarmus bombarda bombardamaxima confringo expulso avadakedavra priorincantato protego', 'nox sonorus fumos'],
  ['shield', 'protego protegototalum protegomaxima protegohorribilis fiantoduri salviohexia', 'caveinimicum repelloinimicum repellomuggletum araniaexumai patronum riddikulus impervius impedimenta immobulus arresto expelliarmus finite', 'stupefy reducto alohomora'],
  ['fire', 'incendio incendiotria inflamare lacarnum pestis', 'flagrante flagrate vermillious verdimillious vermillioustria periculum bombarda bombardamaxima confringo expulso lumos lumosmaxima lumossolem lumosduo partis eyeofrabbit draconifors', 'aguamenti glacius ventus'],
  ['blast', 'bombarda bombardamaxima confringo expulso', 'reducto fracto finestra deprimo defodio eyeofrabbit incendio incendiotria inflamare lacarnum pestis vermillious verdimillious vermillioustria periculum', 'levioso impedimenta silencio'],
  ['float', 'wingardium levioso mobiliarbus mobilicorpus', 'levicorpus ascendio alarte locomotor piertotum accio carperetractum arresto inflatus ebublio liberacorpus', 'descendo duro orbis'],
  ['reveal', 'revelio specialis homenum aparecium apparevestigium', 'priorincantato legilimens lumos lumosmaxima lumossolem lumosduo pointme reparifarge finite dissendium', 'obscuro caveinimicum evanesco'],
  ['open', 'alohomora cistem dissendium', 'partis bombarda bombardamaxima confringo expulso reducto fracto finestra diffindo emancipare relashio defodio deprimo anapneo', 'colloportus protego petrificus'],
  ['bind', 'petrificus petrificustria incarcerous brachiabindo fulgari locomotormortis', 'immobulus impedimenta colloshoo ebublio stupefy langlock mimblewimble obscuro somnium duro levicorpus arresto glacius glaciusduo carperetractum', 'relashio emancipare rennervate'],
  ['mute', 'silencio langlock mimblewimble oscausi', 'muffliato quietus petrificus petrificustria stupefy somnium slugulus avadakedavra anapneo', 'sonorus cantis rictusempra'],
  ['curse', 'avadakedavra crucio imperio', '', 'sectumsempra morsmordre pestis'],
  ['undo', 'nox quietus finite surgito liberacorpus meteolojinx vipera reparifarge', 'rennervate emancipare relashio deletrius reparo oculusreparo harmonia evanesco evanesce anapneo descendo reducio vulnera alohomora', 'geminio sonorus incendio'],
  ['weather', 'ventus metelojinx meteolojinx', 'fumos fumosduo nebulus glacius glaciusduo aguamenti aquaeructo lumossolem periculum morsmordre finite', 'incendio defodio avis'],
  ['smoke', 'fumos fumosduo nebulus', 'incendio incendiotria inflamare lacarnum pestis metelojinx bombarda bombardamaxima confringo expulso eyeofrabbit morsmordre patronum ectomatic', 'ventus lumos glacius'],
  ['summon', 'avis serpensortia', 'patronum slugulus avifors ducklifors draconifors lapifors snufflifors piscifors pullus vermiculus oppugno accio riddikulus morsmordre', ''],
  ['face', 'densaugeo melofors anteoculatia engorgioskullus oscausi', 'furnunculus langlock mimblewimble entomorphis mucus mucustria riddikulus slugulus obscuro reparifarge ducklifors', 'tarantallegra locomotormortis colloshoo'],
  ['legs', 'tarantallegra locomotorwibbly locomotormortis colloshoo', 'petrificus petrificustria brachiabindo immobulus impedimenta levicorpus stupefy incarcerous fulgari imperio carperetractum ebublio', 'densaugeo langlock mucus'],
  ['push', 'flipendo flipendomaxima flipendotria everte', 'depulso expulso repelloinimicum stupefy waddiwasi bombarda bombardamaxima confringo expelliarmus alarte levicorpus ventus petrificus reducto oppugno relashio', 'accio incarcerous somnium'],
  ['flop', 'brackium peskipiksi eyeofrabbit sunshine', '', 'engorgio levicorpus tarantallegra'],
].map(([id, a, b, c]) => ({ id, in: a.split(' '), near: b.split(' '), out: c ? c.split(' ') : [] }));

// 짝이 되는 주문: [답이 되는 주문(글은 lang/*.js의 bank.pairs), 문제에 나온 주문, 오답에서 뺄 꼬리표]
const PAIRS = [
  ['nox', 'lumos', 'undo light'], ['quietus', 'sonorus', 'hush mute undo sound'], ['liberacorpus', 'levicorpus', 'undo release lower float'],
  ['colloportus', 'alohomora', 'unlock shield camp'], ['alohomora', 'colloportus', 'unlock smash blast undo vanish cut'], ['reducio', 'engorgio', 'shrink undo vanish'],
  ['engorgio', 'reducio', 'grow undo'], ['rennervate', 'stupefy', 'undo wound'], ['vipera', 'serpensortia', 'snake vanish undo fire burn shield @fight @dark @change'],
  ['meteolojinx', 'metelojinx', 'undo proof wind storm'], ['depulso', 'accio', 'push shoot repel blast wind path'], ['accio', 'depulso', 'pull'],
  ['descendo', 'ascendio', 'lower sink dig'], ['vulnera', 'sectumsempra', 'wound bandage bone undo fix'], ['oppugno', 'avis', 'attack push shoot control move animate'],
  ['emancipare', 'incarcerous', 'release undo cut unlock smash blast burn fire'], ['aguamenti', 'incendio', 'water ice undo smoke wind storm vanish shield camp path'], ['protego', 'stupefy', 'shield camp undo @fight @bind'],
];

// 이름을 묻는 문제는 언어마다 다르다. 한국어는 한글과 영어 철자를 잇고(read, write), 영어는 소리와 갈래와 발음을 묻는다(name, kind, pron)
let bank = null, made = '';
export function all() {
  const key = lang + SPELLS.length; if (made === key) return bank; const o = [], add = (t, k, s) => o.push({ id: `${t}:${k}`, t, k, s }), N = t.bank.names; made = key;
  for (const s of ALL) { add('what', s.id, s.id); add('do', s.id, s.id); for (const n of N) if (n !== 'pron' || (s.pron && !s.guess)) add(n, s.id, s.id); if (s.sit) add('case', s.id, s.id); add('hear', s.id, s.id); }
  for (const s of SPELLS) for (const k of ['move', 'shape', 'order']) add(k, s.id, s.id);
  for (const g of SETS) { for (const id of g.in) add('set', `${g.id}.${id}`, id); for (const id of g.out) add('not', `${g.id}.${id}`, id); }
  for (const [a] of PAIRS) add('pair', a, a);
  return bank = o;
}

export const entryOf = id => (index?.of === all() ? index : index = Object.assign(new Map(all().map(e => [e.id, e])), { of: all() })).get(id);
let index = null;

/* ---------- 난이도 ---------- */
// 쉬움: 학년 주문만, 서로 뚜렷이 다른 보기. 보통: 모든 주문. 어려움: 비슷한 보기와 철자·순서·소리 문제가 많다
export const LV = ['easy', 'mid', 'hard'], PAY = { easy: 1, mid: 2, hard: 3 }, BONUS = { easy: 7, mid: 14, hard: 21 };          // 한 문제를 맞힐 때와 열 문제를 다 맞혔을 때 받는 시클. 만점이면 꼭 1·2·3갈레온이 된다
const PLAN = {
  easy: [['what', 3], ['do', 2], ['case', 2], ['read name', 1], ['move shape', 1], ['hear kind', 1]],
  mid: [['what', 2], ['do', 1], ['case', 2], ['read write name kind pron', 1], ['set not', 1], ['move shape order', 1], ['hear', 1], ['pair what case', 1]],
  hard: [['what', 1], ['do', 1], ['case', 1], ['write pron', 1], ['read name kind', 1], ['set not', 1], ['pair', 1], ['order shape', 1], ['move', 1], ['hear', 1]],
};
const EASY = PLAN.easy.flatMap(p => p[0].split(' ')), suits = (e, lv) => lv !== 'easy' || (EASY.includes(e.t) && byId[e.s].year !== null);

/* ---------- 보기 만들기 ---------- */
// 갈래를 묻는 문제의 오답은 이 주문이 들어갈 만하지 않은 갈래로
const NEARCAT = { light: 'elem', elem: 'light fight', fight: 'elem dark', guard: 'fight', dark: 'fight', heal: 'thing undo', move: 'thing bind', find: 'undo', change: 'thing', thing: 'change heal', bind: 'fight prank move', mind: 'dark prank bind', prank: 'bind mind fight', undo: 'heal find' };
// 효과가 비슷해 답이 둘로 보일 수 있는 주문은 오답에서 뺀다. 쉬움은 먼 갈래에서, 보통은 같은 갈래에서 둘, 어려움은 셋 모두 같은 갈래에서 먼저 고른다
function others(a, lv, more = [], ok = () => true, n = 3) {
  const out = [], put = L => { for (const s of mixUp(L)) { if (out.length >= n) return; if (!clash(a, s, more) && ok(s) && !out.some(q => q === s || q.effect === s.effect)) out.push(s); } };
  const pool = (lv === 'easy' ? SPELLS : ALL).filter(s => s !== a), own = s => s.cat === a.cat, by = s => NEARCAT[a.cat].split(' ').includes(s.cat);
  if (lv === 'easy') { put(pool.filter(s => !own(s) && !by(s))); put(pool.filter(s => !own(s))); put(pool); return out; }
  put(pool.filter(own)); if (lv === 'hard') put(pool.filter(by)); else if (out.length === n) out.pop(); put(pool.filter(s => !own(s))); return out;
}
// 이름을 묻는 문제의 오답은 글자가 비슷한 것으로. 쉬움은 첫 글자부터 다른 것으로
function alike(a, lv) {
  const w = s => s.name.toLowerCase(), A = w(a); if (lv === 'easy') return mixUp(SPELLS.filter(s => s !== a && s.title !== a.title && w(s)[0] !== A[0])).slice(0, 3);
  const P = (x, y) => { let i = 0; while (i < 6 && x[i] && x[i] === y[i]) i++; return i; }, rev = t => [...t].reverse().join('');
  const score = s => { const B = w(s); return P(A, B) * 1.5 + P(rev(A), rev(B)) - Math.abs(A.length - B.length) * .35 + (A.split(' ').length === B.split(' ').length ? 1.5 : 0) + Math.random() * (lv === 'hard' ? .3 : 1.2); };
  return ALL.filter(s => s !== a && s.title !== a.title).map(s => [score(s), s]).sort((p, q) => q[0] - p[0]).slice(0, 3).map(p => p[1]);
}
// 동작을 묻는 문제의 오답은 눈으로 가려낼 수 있을 만큼 다른 동작으로. 어려움은 그 가운데 가까운 것에서 고른다
function moves(a, lv) { const L = SPELLS.filter(s => !twins(s.id, a.id)).map(s => [gapOf(s.id, a.id), s]).sort((p, q) => p[0] - q[0]).map(p => p[1]); return mixUp(lv === 'easy' ? L.slice(-14) : lv === 'hard' ? L.slice(0, 5) : L).slice(0, 3); }
const line = s => s.steps.map(x => x.split('. ')[0]).join(' → ');          // 덧붙인 설명은 빼고 동작만 쓴다
export const kinds = () => Object.keys(t.cats);
// 문제의 글과, 보기 하나를 보여 주는 방법(show). 공책에서도 쓴다
export function face(e) {
  const a = byId[e.s], T = t.bank, q = { id: e.id, t: e.t, s: e.s, wide: false, lead: '', big: '', ask: '', show: s => ({ text: s.title }) }, g = e.t === 'set' || e.t === 'not' ? T.sets[e.k.split('.')[0]] : '';
  switch (e.t) {
    case 'what': q.ask = a.ask; break;
    case 'do': q.ask = T.do(a.title); q.show = s => ({ text: s.effect }); q.wide = true; break;
    case 'case': q.lead = a.sit; q.ask = T.case; break;
    case 'read': q.big = a.name; q.ask = T.read; break;
    case 'write': q.big = a.title; q.ask = T.write; q.show = s => ({ text: s.name }); break;
    case 'name': q.ask = T.name; break;
    case 'pron': q.big = a.pron; q.ask = T.pron; break;
    case 'kind': q.ask = T.kind(a.title); q.show = s => ({ text: t.cats[s.cat] }); break;
    case 'set': q.ask = T.set(g); break;
    case 'not': q.ask = T.not(g); break;
    case 'pair': q.ask = T.pairs[e.k]; break;
    case 'move': q.ask = T.move; break;
    case 'shape': q.ask = T.shape(a.title); q.show = s => ({ rune: s.id }); break;
    case 'order': q.ask = T.order(a.title); q.show = s => ({ text: line(s) }); q.wide = true; break;
    case 'hear': q.ask = T.hear; q.show = s => ({ text: s.effect }); q.wide = true; break;
  }
  return q;
}
const wrongs = {
  what: (a, lv) => others(a, lv), do: (a, lv) => others(a, lv), hear: (a, lv) => others(a, lv), case: (a, lv) => others(a, lv, a.not), read: alike, write: alike, name: alike, pron: alike, move: moves, shape: moves, order: moves,
  kind: a => mixUp(kinds().filter(k => k !== a.cat && !NEARCAT[a.cat].split(' ').includes(k))).slice(0, 3).map(k => ({ cat: k })),
  set(a, lv, e) { const g = SETS.find(x => e.k.startsWith(x.id + '.')), no = [...g.in, ...g.near], hard = g.out.map(i => byId[i]), L = mixUp(ALL.filter(s => !no.includes(s.id) && !g.out.includes(s.id))); return lv === 'hard' ? [...mixUp(hard), ...L].slice(0, 3) : mixUp([...hard, ...L.slice(0, 4)]).slice(0, 3); },
  not: (a, lv, e) => mixUp(SETS.find(x => e.k.startsWith(x.id + '.')).in).slice(0, 3).map(i => byId[i]),
  pair(a, lv, e) { const p = PAIRS.find(x => x[0] === e.k); return others(a, lv, p[2].split(' '), s => s.id !== p[1]); },
};
// 뽑은 문제를 화면에 낼 모양으로 바꾼다. opts: [{ s: 주문 id(갈래는 cat:이름), text | rune }], hit: 정답의 자리
export function make(e, lv = 'mid') {
  const a = byId[e.s], q = face(e), L = mixUp([a, ...wrongs[e.t](a, lv, e)]); q.opts = L.map(s => ({ s: s.id || `cat:${s.cat}`, ...q.show(s) })); q.hit = L.indexOf(a); q.pick = null; q.cut = []; q.paid = 0; return q;
}
// 공책에 적어 둔 답(주문 id나 cat:이름)을 그 문제의 보기 모양으로
export const option = (e, key) => { const s = key?.startsWith?.('cat:') ? { cat: key.slice(4) } : byId[key]; return s && (s.id || t.cats[s.cat]) ? face(e).show(s) : null; };

/* ---------- 한 판 뽑기 ---------- */
export const ROUND = 10, SOUNDS = ['hear', 'name'];          // 소리를 들어야 풀 수 있는 유형
// seen: { 문제 id: 1(맞힘) | 0(틀림) }. 풀지 않은 문제를 먼저 내고, 틀렸던 문제는 세 개까지 다시 낸다. wrong이면 난이도와 상관없이 틀린 문제를 앞세운다
export function draw(seen = {}, { wrong = false, mute = false, lv = 'mid' } = {}) {
  const A = all().filter(e => !(mute && SOUNDS.includes(e.t))), B = A.filter(e => suits(e, lv)), used = new Set(), out = [];
  const take = (L, n) => { for (const e of mixUp(L)) { if (n <= 0 || out.length >= ROUND) return n; if (used.has(e.s)) continue; used.add(e.s); out.push(e); n--; } return n; };
  take((wrong ? A : B).filter(e => seen[e.id] === 0), wrong ? ROUND : 3); if (wrong) out.push(...mixUp(A.filter(e => seen[e.id] === 0 && !out.includes(e))).slice(0, ROUND - out.length));          // 틀린 문제만 다시 풀 때는 같은 주문의 문제가 겹쳐도 된다
  const have = {}; for (const e of out) have[e.t] = (have[e.t] || 0) + 1;
  for (const [ts, n] of PLAN[lv]) { let need = n; const T = ts.split(' '); for (const t of T) while (need > 0 && have[t] > 0) { have[t]--; need--; } if (need > 0) { const L = B.filter(e => T.includes(e.t)); need = take(L.filter(e => seen[e.id] === undefined), need); if (need > 0) take(L, need); } }
  take(B.filter(e => seen[e.id] === undefined), ROUND); take(B, ROUND);
  return mixUp(out).map(e => make(e, lv));
}
