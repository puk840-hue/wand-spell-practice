// 문제은행: 주문책에 실린 주문 179개로 만든 선다형 문제. 한 판에 10문제씩 뽑는다. 문제의 글은 lang/*.js의 bank에 있다.
// 문제마다 바뀌지 않는 이름(id)이 있어, 푼 문제와 틀린 문제를 기억해 두었다가 다음 판에 쓴다.
import { SPELLS, ALL, byId } from './spells.js';
import { twins } from './judge.js';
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

/* ---------- 보기 만들기 ---------- */
// 오답은 같은 갈래에서 먼저 고르고, 효과가 비슷해 답이 둘로 보일 수 있는 주문은 뺀다
function others(a, more = [], ok = () => true, n = 3) {
  const out = [], put = L => { for (const s of mixUp(L)) { if (out.length >= n) return; if (!clash(a, s, more) && ok(s) && !out.some(q => q === s || q.effect === s.effect)) out.push(s); } };
  const pool = ALL.filter(s => s !== a); put(pool.filter(s => s.cat === a.cat)); if (out.length === n) out.pop(); put(pool.filter(s => s.cat !== a.cat)); return out;
}
// 이름을 묻는 문제의 오답은 글자가 비슷한 것으로
function alike(a, ok = () => true) {
  const w = s => s.name.toLowerCase(), A = w(a), P = (x, y) => { let i = 0; while (i < 6 && x[i] && x[i] === y[i]) i++; return i; }, rev = t => [...t].reverse().join('');
  const score = s => { const B = w(s); return P(A, B) * 1.5 + P(rev(A), rev(B)) - Math.abs(A.length - B.length) * .35 + (A.split(' ').length === B.split(' ').length ? 1.5 : 0) + Math.random() * 1.2; };
  return ALL.filter(s => s !== a && s.title !== a.title && ok(s)).map(s => [score(s), s]).sort((p, q) => q[0] - p[0]).slice(0, 3).map(p => p[1]);
}
// 동작을 묻는 문제의 오답은 눈으로 가려낼 수 있을 만큼 다른 동작으로
const moves = a => mixUp(SPELLS.filter(s => !twins(s.id, a.id))).slice(0, 3);
// 갈래를 묻는 문제의 오답은 이 주문이 들어갈 만하지 않은 갈래로
const NEARCAT = { light: 'elem', elem: 'light fight', fight: 'elem dark', guard: 'fight', dark: 'fight', heal: 'thing undo', move: 'thing bind', find: 'undo', change: 'thing', thing: 'change heal', bind: 'fight prank move', mind: 'dark prank bind', prank: 'bind mind fight', undo: 'heal find' };
const line = s => s.steps.map(x => x.split('. ')[0]).join(' → ');          // 덧붙인 설명은 빼고 동작만 쓴다
export const kinds = () => Object.keys(t.cats);
// 뽑은 문제를 화면에 낼 모양으로 바꾼다. opts: [{ s: 주문 id, text | rune }], hit: 정답의 자리
export function make(e) {
  const a = byId[e.s], g = SETS.find(x => e.k.startsWith(x.id + '.')), T = t.bank, q = { id: e.id, t: e.t, s: e.s, wide: false, big: '' }; let bad = [], show = s => ({ text: s.title });
  switch (e.t) {
    case 'what': q.ask = a.ask; bad = others(a); break;
    case 'do': q.ask = T.do(a.title); bad = others(a); show = s => ({ text: s.effect }); q.wide = true; break;
    case 'case': q.lead = a.sit; q.ask = T.case; bad = others(a, a.not); break;
    case 'read': q.big = a.name; q.ask = T.read; bad = alike(a); break;
    case 'write': q.big = a.title; q.ask = T.write; bad = alike(a); show = s => ({ text: s.name }); break;
    case 'name': q.ask = T.name; bad = alike(a); break;
    case 'pron': q.big = a.pron; q.ask = T.pron; bad = alike(a); break;
    case 'kind': { const far = kinds().filter(k => k !== a.cat && !NEARCAT[a.cat].split(' ').includes(k)); q.ask = T.kind(a.title); bad = mixUp(far).slice(0, 3).map(k => ({ cat: k })); show = s => ({ text: t.cats[s.cat] }); } break;
    case 'set': q.ask = T.set(T.sets[g.id]); { const no = [...g.in, ...g.near], L = ALL.filter(s => !no.includes(s.id)), hard = g.out.map(i => byId[i]); bad = mixUp([...hard, ...mixUp(L.filter(s => !g.out.includes(s.id))).slice(0, 4)]).slice(0, 3); } break;
    case 'not': q.ask = T.not(T.sets[g.id]); bad = mixUp(g.in).slice(0, 3).map(i => byId[i]); break;
    case 'pair': { const p = PAIRS.find(x => x[0] === e.k); q.ask = T.pairs[e.k]; bad = others(a, p[2].split(' '), s => s.id !== p[1]); } break;
    case 'move': q.ask = T.move; bad = moves(a); break;
    case 'shape': q.ask = T.shape(a.title); bad = moves(a); show = s => ({ rune: s.id }); break;
    case 'order': q.ask = T.order(a.title); bad = moves(a); show = s => ({ text: line(s) }); q.wide = true; break;
    case 'hear': q.ask = T.hear; bad = others(a); show = s => ({ text: s.effect }); q.wide = true; break;
  }
  const L = mixUp([a, ...bad]); q.opts = L.map(s => ({ s: s.id, ...show(s) })); q.hit = L.indexOf(a); q.pick = null; return q;
}

/* ---------- 한 판 뽑기 ---------- */
export const ROUND = 10, SOUNDS = ['hear', 'name'];          // 소리를 들어야 풀 수 있는 유형
const PLAN = [['what', 2], ['do', 1], ['case', 2], ['read write name kind pron', 1], ['set not', 1], ['move shape order', 1], ['hear', 1], ['pair what case', 1]];
// seen: { 문제 id: 1(맞힘) | 0(틀림) }. 풀지 않은 문제를 먼저 내고, 틀렸던 문제는 세 개까지 다시 낸다. wrong이면 틀린 문제를 앞세운다
export function draw(seen = {}, { wrong = false, mute = false } = {}) {
  const B = all().filter(e => !(mute && SOUNDS.includes(e.t))), used = new Set(), out = [];
  const take = (L, n) => { for (const e of mixUp(L)) { if (n <= 0 || out.length >= ROUND) return n; if (used.has(e.s)) continue; used.add(e.s); out.push(e); n--; } return n; };
  take(B.filter(e => seen[e.id] === 0), wrong ? ROUND : 3);
  const have = {}; for (const e of out) have[e.t] = (have[e.t] || 0) + 1;
  for (const [ts, n] of PLAN) { let need = n; const T = ts.split(' '); for (const t of T) while (need > 0 && have[t] > 0) { have[t]--; need--; } if (need > 0) { const L = B.filter(e => T.includes(e.t)); need = take(L.filter(e => seen[e.id] === undefined), need); if (need > 0) take(L, need); } }
  take(B.filter(e => seen[e.id] === undefined), ROUND); take(B, ROUND);
  return mixUp(out).map(make);
}
