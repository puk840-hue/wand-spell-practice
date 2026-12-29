// 앱 전체가 함께 보는 상태, 네 가지 모드, 지금 무엇을 할 수 있는지 묻는 함수들
import { SPELLS, byId } from './spells.js';
import { MISSIONS } from './missions.js';
import { Voice } from './voice.js';
import { store } from './store.js';

export const MODE = {
  beg: { kr: '초급', cap: 1, name: '초급', text: '보기 네 개 가운데 알맞은 주문을 고릅니다. 카메라와 마이크가 필요 없습니다.' },
  mid: { kr: '중급 1단계', cap: 2, name: '1단계', text: '마우스나 손가락으로 화면에 주문 동작을 그립니다.' },
  cam: { kr: '중급 2단계', cap: 2, name: '2단계', text: '카메라를 켜고 지팡이를 직접 휘두릅니다.' },
  adv: { kr: '고급', cap: 3, name: '고급', text: '지팡이를 휘두르면서 주문도 외칩니다. 카메라와 마이크를 함께 씁니다.' },
};
let mode = store.get('mode', 'beg');
if (store.get('v', 1) < 2) {          // 예전 기록: 중급에서 카메라를 쓰던 사람은 2단계로 옮긴다
  if (mode === 'mid' && store.get('input', 'sticker') !== 'touch') mode = 'cam'; store.set('mode', mode); store.set('v', 2);
}
export const S = {
  view: 'intro', mode: MODE[mode] ? mode : 'beg', look: store.get('look', 'first'), step: 'demo', spell: byId[store.get('spell', 'protego')] || SPELLS[0],
  input: store.get('input', 'sticker'), ready: false, cam: false, calib: false, picked: null, busy: '', err: '', voiceErr: '', cams: [], camId: '',
  stars: store.get('stars', {}), solved: store.get('solved', {}),
  m: 0, hint: 0, fix: 0, fixing: false, vis: 0, mem: {}, note: '', res: null, soft: '', q: null, opts: [], out: [],
  rec: null, recNote: '', sure: false, loaded: false,
  find: '', cat: '', open: '',                                          // 주문책: 찾는 말, 갈래, 펼친 주문
  z: { on: 'home', list: [], i: 0 }, log: { seen: {}, best: 0, rounds: 0, ...store.get('quiz', {}) },      // 퀴즈: 이번 판과 지금까지의 기록
};
S.m = Math.max(0, MISSIONS.findIndex(m => !S.solved[m.id]));

// 중급 1단계는 언제나 화면에 그리기, 2단계는 언제나 카메라. 고급은 고른 방식을 따른다
export const inp = () => S.mode === 'mid' || S.mode === 'beg' ? 'touch' : S.mode === 'cam' && S.input === 'touch' ? 'sticker' : S.input;
export const ready = () => inp() === 'touch' || S.ready;
export const voiceOn = () => S.mode === 'adv' && Voice.supported && !S.voiceErr;
export const mission = () => MISSIONS[S.m];
export const acting = () => S.mode !== 'beg' && ready() && !S.calib && ((S.view === 'practice' && S.step !== 'demo') || (S.view === 'mission' && S.fix === 0 && !S.fixing));
