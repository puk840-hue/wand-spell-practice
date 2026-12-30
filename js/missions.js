// 미션: 상황을 보고 알맞은 주문을 골라 시전한다. 글은 lang/ko.js와 lang/en.js의 missions에, 장면은 scenes.js에 있다.
// y: 학년(그 학년 주문을 모두 획득하면 열린다). ans: 답이 되는 주문. no: 답이라고도 볼 수 있어 초급의 틀린 보기로 내지 않는 주문. g: 주문이 향하는 곳. 배경 그림 속 위치(왼쪽 아래가 0, 오른쪽 위가 1)
export const MISSIONS = [
  { id: 'vine', y: 1, ans: ['lumos', 'incendio'], g: [0.5, 0.45] },
  { id: 'fall', y: 1, ans: ['wingardium', 'arresto'], no: ['locomotor'], g: [0.5, 0.62] },
  { id: 'door', y: 2, ans: ['alohomora'], g: [0.5, 0.42] },
  { id: 'troll', y: 2, ans: ['wingardium', 'expelliarmus'], no: ['locomotor'], g: [0.41, 0.86] },
  { id: 'fire', y: 3, ans: ['aguamenti', 'metelojinx'], g: [0.47, 0.42] },
  { id: 'boggart', y: 3, ans: ['riddikulus'], g: [0.5, 0.45] },
  { id: 'glasses', y: 4, ans: ['reparo'], g: [0.5, 0.46] },
  { id: 'scream', y: 5, ans: ['silencio', 'mimblewimble'], g: [0.5, 0.58] },
  { id: 'letter', y: 6, ans: ['revelio', 'specialis'], g: [0.5, 0.5] },
  { id: 'dementor', y: 7, ans: ['patronum'], g: [0.5, 0.6] },
];
