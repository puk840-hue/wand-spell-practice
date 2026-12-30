// 앱 전체가 함께 보는 상태, 획득과 학년, 지금 무엇을 할 수 있는지 묻는 함수들
import { SPELLS, LAB, PLAY, byId, YEARS, ofYear } from './spells.js';
import { MISSIONS } from './missions.js';
import { LEVELS, mine } from './lab.js';
import { Voice } from './voice.js';
import { store } from './store.js';

export const MODES = ['beg', 'mid', 'cam', 'adv'];          // 초급, 중급 1단계, 중급 2단계, 고급
let mode = store.get('mode', 'beg'); const v = store.get('v', 1);
if (v < 2 && mode === 'mid' && store.get('input', 'sticker') !== 'touch') { mode = 'cam'; store.set('mode', mode); }          // 예전 기록: 중급에서 카메라를 쓰던 사람은 2단계로 옮긴다
export const S = {
  view: 'intro', mode: MODES.includes(mode) ? mode : 'beg', look: store.get('look', 'first'), step: 'demo', spell: byId[store.get('spell', '')],
  input: store.get('input', 'sticker'), ready: false, cam: false, calib: false, picked: null, busy: '', err: '', voiceErr: '', cams: [], camId: '',      // busy, err, voiceErr는 글이 아니라 이름이다(글은 lang/*.js)
  stars: store.get('stars', {}), solved: store.get('solved', {}),
  got: store.get('got', {}), know: store.get('know', {}), news: null,          // 획득한 주문, 초급에서 맞힌 횟수, 방금 획득한 주문
  m: 0, hint: 0, fix: 0, fixing: false, vis: 0, mem: {}, note: '', res: null, soft: '', q: null, opts: [], out: [],
  rec: null, recNote: '', sure: false, loaded: false, fold: {}, logNote: '',
  find: '', cat: '', open: '',                                          // 주문책: 찾는 말, 갈래, 펼친 주문
  study: byId[store.get('study', '')], draft: '',                       // 연구실: 칠판에 올린 주문과, 고르고 있는 시작점·방향
  x: { on: 'home', y: 1, list: [], i: 0 }, pass: store.get('exam', {}),      // 학년 시험: 이번 시험과 학년마다 가장 잘 본 점수
  z: { on: 'home', list: [], i: 0 }, log: { seen: {}, best: 0, rounds: 0, ...store.get('quiz', {}) },      // 퀴즈: 이번 판과 지금까지의 기록
};
if (v < 3) {          // 예전 기록: 별을 얻은 주문과, 답이 하나뿐인 미션을 푼 주문은 이미 획득한 것으로 본다
  for (const s of SPELLS) if (S.stars[s.id]) S.got[s.id] = 1; for (const m of MISSIONS) if (S.solved[m.id] && m.ans.length === 1) S.got[m.ans[0]] = 1;
  store.set('got', S.got); store.set('v', 3);
}

/* ---------- 획득과 학년 ---------- */
export const NEED = 3;                                                    // 초급에서 획득하려면 맞혀야 하는 문제 수
export const has = id => !!S.got[id], count = () => SPELLS.filter(s => S.got[s.id]).length;
export const left = y => ofYear(y).filter(s => !S.got[s.id]), full = y => !left(y).length;
export const year = () => YEARS.find(y => !full(y)) || 0;                 // 지금 배우는 학년. 모두 마쳤으면 0
export const todo = () => left(year())[0] || null;                        // 다음에 익힐 주문
// 미션의 답: 학년 주문(ans)과 연구실 주문(lab). 획득한 것만 쓸 수 있다
export const fits = (m, id) => m.ans.includes(id) || !!m.lab?.includes(id), answers = m => [...m.ans, ...m.lab || []].filter(has);
export const open = m => (m.y === 'lab' ? answers(m).some(id => byId[id].year === null) : (full(m.y) || !!S.solved[m.id]) && answers(m).length > 0);          // 연구 미션은 그 답이 되는 연구실 주문을 하나라도 획득하면 열린다
export const nextMission = (i = S.m) => { const n = MISSIONS.length, L = Array.from({ length: n }, (_, k) => (i + 1 + k) % n).filter(k => open(MISSIONS[k])); return L.find(k => !S.solved[MISSIONS[k].id]) ?? L[0] ?? -1; };
// 학년 시험: 그 학년 주문을 모두 획득하고 미션도 모두 풀면 열린다. 다섯 문제 가운데 네 문제를 맞히면 합격
export const PASS_AT = 4, undone = y => MISSIONS.filter(m => m.y === y && !S.solved[m.id]).length, cleared = y => y !== 'lab' && full(y) && !undone(y), passed = y => (S.pass[y] || 0) >= PASS_AT;
/* ---------- 연구실 ---------- */
export const free = s => s.year === null, banned = s => s.year === 0 || s.id === 'avadakedavra';          // free: 연구실에서 정하는 주문. banned: 연습만 할 수 있는 금지된 주문
export const found = () => LAB.filter(s => has(s.id)).length, waiting = () => mine().filter(s => !has(s.id)), untried = () => LEVELS.flat().find(s => !s.way) || null;      // 획득한 수, 정했지만 아직 획득하지 않은 주문, 다음에 연구할 주문
if (!LAB.includes(S.study)) S.study = untried() || LAB[0];
S.draft = S.study.way || '';
if (!PLAY.includes(S.spell)) S.spell = todo() || SPELLS[0];
S.m = Math.max(0, nextMission(-1));

// 중급 1단계와 연구실은 언제나 화면에 그리기, 2단계는 언제나 카메라. 고급은 고른 방식을 따른다
export const inp = () => S.view === 'lab' || S.mode === 'mid' || S.mode === 'beg' ? 'touch' : S.mode === 'cam' && S.input === 'touch' ? 'sticker' : S.input;
export const ready = () => inp() === 'touch' || S.ready;
export const voiceOn = () => S.mode === 'adv' && Voice.supported && !S.voiceErr;
export const mission = () => MISSIONS[S.m], playing = () => S.view === 'mission' && open(mission());      // playing: 잠기지 않은 미션을 보고 있는지
export const task = () => S.view === 'exam' && S.x.on === 'play' ? S.x.list[S.x.i] : null, quest = () => task() || mission();      // task: 지금 풀고 있는 시험 문제. quest: 지금 주문을 써야 하는 것(ans에 답이 있다)
export const acting = () => S.mode !== 'beg' && ready() && !S.calib && ((S.view === 'practice' && S.step !== 'demo') || (playing() && S.fix === 0 && !S.fixing) || task()?.pick === null);
