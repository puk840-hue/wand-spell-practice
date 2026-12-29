// 주문책에 실린 모든 주문. 연습할 수 있는 16개는 spells.js에 있고, 여기에는 읽기와 퀴즈로만 익히는 163개가 있다.
// 163개는 모양이나 순서가 정확하지 않아 연습과 미션에 쓰지 않는다. 동작과 그림은 참고용이다.
import { SPELLS, byId } from './spells.js';
export const CATS = { light: '빛과 소리', elem: '불·물·바람', fight: '결투와 공격', guard: '방어와 보호', dark: '어둠의 마법', heal: '치료와 수리', move: '옮기고 띄우기', find: '열고 찾기', change: '변신과 불러내기', thing: '물건 다루기', bind: '묶고 멈추기', mind: '마음과 기억', prank: '장난과 골탕', undo: '풀고 되돌리기' };
const SRC = ['게임 〈호그와트 미스터리〉', '게임 〈퍼즐 앤 스펠〉, 유니버설 재팬 안내', '유니버설 스튜디오 공식 지팡이 지도, 유니버설 재팬 안내', '위키 그림 (작품 표기 없음)', '게임 〈위저드 유나이트〉, 카노', '게임 〈위저드 유나이트〉', '카노 코딩 지팡이 방향 순서표, 모양은 〈호그와트 미스터리〉와 같음', '위저딩 월드 공식 그림', '포터모어', '게임 〈호그와트 레거시〉', '게임 〈호그와트 레거시〉 (위키에 순서 설명 있음)', '공식 상품 〈매직 캐스터 완드〉', '게임 〈원더북: 주문의 책〉', '보드게임 〈호그와트 배틀〉', '게임 〈비밀의 방〉 PC판', '유니버설 스튜디오 공식 지팡이 지도', '게임 〈호그와트 미스터리〉, 포터모어', '유니버설 재팬 안내, 모양은 〈호그와트 미스터리〉', '카노 코딩 지팡이 방향 순서표', '게임 〈호그와트 미스터리〉, 원더북', '유니버설 스튜디오 공식 지팡이 지도, 〈퍼즐 앤 스펠〉', '포터모어 결투 화면의 글자 순서', '게임 〈호그와트 미스터리〉 (게임 화면의 시작 표시)'];
// 한 줄에 하나씩: id|이름|한글|영어 발음|효과|꼬리표|참고 동작|출처 번호|참고 그림|방향이 알려졌는지|효과 문제|상황 문제
// 꼬리표가 하나라도 겹치는 주문은 효과가 비슷하므로 퀴즈에서 서로의 오답으로 내지 않는다. 상황 문제 앞의 [ ]는 더 빼야 할 꼬리표나 @갈래다
const TEXT = `
# light
lumosmaxima|Lumos Maxima|루모스 막시마||아주 밝은 빛을 낸다|light|한 번 튕긴다 > 지팡이를 뒤로 당긴다 > 다시 한 번 튕긴다||||넓은 곳을 환하게 비추는 아주 밝은 빛을 내는 주문은?|[patronus fire spark green write]넓은 동굴이 깜깜합니다. 작은 불빛으로는 몇 걸음 앞밖에 보이지 않습니다.
lumossolem|Lumos Solem|루모스 솔렘||햇빛 같은 섬광을 쏜다|light|지팡이를 대상에게 겨눈다||||햇빛처럼 눈부신 빛을 쏘는 주문은?|[fire burn spark green]햇빛을 싫어하는 덩굴이 친구를 휘감았습니다. 햇빛 같은 빛을 쏘아야 놓아줄 것 같습니다.
lumosduo|Lumos Duo|루모스 듀오||빛을 한 줄기로 모아 비춘다|light|바닥을 따라 지팡이를 미끄러뜨린다 > 겨눈다||||빛을 한 줄기로 모아 비추는 주문은?|
sonorus|Sonorus|소노러스||목소리를 크게 키운다|sound|지팡이를 대상에게 겨눈다||||목소리를 확성기처럼 키우는 주문은?|경기장에 모인 수천 명에게 안내할 말이 있는데 마이크가 없습니다.
muffliato|Muffliato|머플리아토|muff-LEE-ah-toe|주변 사람이 대화를 듣지 못하게 한다|hush mute|귀나 숫자 3을 닮은 모양|0|M18 44C22 12 48 2 68 6C74 12 74 22 70 28L48 36L72 48L48 58L70 70C74 102 20 102 16 74|0|옆 사람이 우리 대화를 엿듣지 못하게 하는 주문은?|[sleep confuse camp]비밀 이야기를 해야 하는데 옆자리 사람이 자꾸 귀를 기울입니다.
flagrate|Flagrate|플라그레이트||허공에 불타는 글씨를 남긴다|write|허공에 글씨나 표시를 그린다||||허공이나 문에 불타는 표시를 남기는 주문은?|[spark green fire burn color cut]똑같이 생긴 문이 여러 개라 지나온 문마다 불꽃 표시를 해 두려고 합니다.
vermillious|Vermillious|버밀리어스|vur-MILL-ee-us|붉은 불꽃을 쏜다|spark|내려오다 작은 고리를 도는 모양|0|M56 6C30 34 28 62 40 68C60 76 72 44 56 42C42 44 48 72 54 94|0|지팡이에서 붉은 불꽃을 쏘는 주문은?|
verdimillious|Verdimillious|버디밀리어스||초록 불꽃을 쏜다|green|앞으로 긋는다||||지팡이에서 초록 불꽃을 쏘는 주문은?|
vermillioustria|Vermillious Tria|버밀리어스 트리아||더 강한 붉은 불꽃을 쏜다|spark|아래로 내리긋는다||||붉은 불꽃을 아주 세게 쏘는 주문은?|
periculum|Periculum|페리큘럼||하늘로 붉은 구조 신호를 쏜다|spark|지팡이를 하늘로 겨눈다||||하늘로 붉은 신호를 쏘아 구조를 부르는 주문은?|[green light write compass fire smoke sound mark patronus blast]깊은 숲에서 길을 잃었습니다. 멀리서도 보이게 하늘로 구조 신호를 보내야 합니다.
cantis|Cantis|칸티스|CAN-tis|상대가 노래를 부르게 한다|sing|음표 모양|0|M44 62C40 40 16 40 14 62C12 84 50 92 62 56C68 38 68 22 68 6C74 32 84 40 96 42|0|상대가 갑자기 노래를 부르게 하는 주문은?|
# elem
incendiotria|Incendio Tria|인센디오 트리아||푸른 불길을 일으킨다|fire|아래로 내리긋는다||||푸른 불길을 일으키는 주문은?|
inflamare|Inflamare|인플라마레||작은 불덩이로 불을 붙인다|fire|삼각형을 그린다||||작은 불덩이를 날려 불을 붙이는 주문은?|
lacarnum|Lacarnum Inflamari|라카르눔 인플라마리|la-KAR-num in-flah-MAR-ee|옷에 불을 붙인다|fire|인센디오와 비슷하지만 오른쪽이 둥근 모양|0|M6 84L50 12C90 30 100 60 88 94C74 66 50 68 36 84|0|상대의 옷자락에 불을 붙이는 주문은?|
flagrante|Flagrante|플라그란테|flah-GRAHN-tay|물건을 만지면 데게 만든다|burn fire|왼쪽이 막힌 X 모양|0|M78 8L22 84C14 92 10 90 10 76L10 24C10 8 16 6 24 16L78 92|0|만지는 사람이 손을 데도록 물건에 거는 주문은?|도둑이 보물에 손을 대면 바로 데도록 해 두려고 합니다.
aquaeructo|Aqua Eructo|아쿠아 이럭토||강한 물줄기를 뿜는다|water|지팡이를 대상에게 겨눈다||||지팡이에서 강한 물줄기를 뿜는 주문은?|
glacius|Glacius|글레이시우스|GLAY-see-us|대상을 얼린다|ice|뾰족한 얼음산 두 개를 그리고 밑을 되돌아오는 모양|0|M4 76C24 68 30 56 36 34C44 10 48 60 54 60C62 56 62 14 72 8C82 10 72 56 90 60C106 70 92 86 84 86C74 88 70 78 60 78C52 80 44 90 28 84|0|대상을 꽁꽁 얼리는 주문은?|[float]배도 다리도 없는 연못을 걸어서 건너야 합니다. 물을 얼리면 될 것 같습니다.
glaciusduo|Glacius Duo|글레이시우스 듀오||대상을 더 강하게 얼린다|ice|앞으로 긋는다||||대상을 한층 강하게 얼리는 주문은?|
ventus|Ventus|벤투스|VEN-tuss|회오리바람을 쏜다|wind|왼쪽 위에서 시작한다 > 가운데 아래로 내린다 > 오른쪽 위로 올린다. 글자 V와 같다|1|M20 12L50 90L80 12|1|지팡이에서 회오리바람을 쏘는 주문은?|[push float]바람 한 점 없는 호수 한가운데에서 돛단배가 멈췄습니다. 돛에 바람을 보내야 합니다.
metelojinx|Metelojinx|메텔로징크스|meh-TELL-oh-jinks|좁은 곳에 폭풍우를 일으킨다|storm wind|가운데에서 시작해 왼쪽으로 작은 반원을 그린다 > 되돌아 오른쪽으로 큰 반원을 그린다|2|M60 80C58 40 24 42 16 90C14 2 86 2 90 90|1|방처럼 좁은 곳에 폭풍우를 일으키는 주문은?|
fumos|Fumos|퓨모스|FYOO-moss|연기 장막을 친다|smoke|물고기 모양의 고리|0|M94 86L66 50C46 10 10 10 8 48C8 84 50 86 66 50L94 14|0|연기 장막을 쳐서 시야를 가리는 주문은?|[bind blind]뒤쫓아 오는 사람이 있습니다. 연기로 시야를 가리고 달아나야 합니다.
fumosduo|Fumos Duo|퓨모스 듀오||연기 장막을 여러 겹 친다|smoke|위로 휘두른다 > 아래로 튕긴다||||연기 장막을 여러 겹으로 치는 주문은?|
nebulus|Nebulus|네뷸러스|NEB-yoo-lus|안개를 피운다|smoke|낮은 아치에 작은 고리 두 개가 달린 모양|3|M6 78C12 56 20 44 32 36C42 44 38 56 30 54C22 50 26 40 36 34C46 28 56 28 66 34C76 42 74 54 66 54C60 50 62 40 70 36C82 46 88 58 94 74|0|사방에 안개를 피우는 주문은?|
# fight
flipendo|Flipendo|플리펜도|fli-PEN-doh|상대를 밀쳐 낸다|push|왼쪽에서 시작해 오른쪽 아래로 긋는다 > 위로 높이 올린다 > 짧게 내려갔다가 다시 위로 튕긴다|4|M10 36L34 88L60 14C66 14 64 40 78 40C88 40 90 28 90 14|1|결투에서 상대를 밀쳐 내는 주문은?|
flipendomaxima|Flipendo Maxima|플리펜도 막시마||상대를 아주 세게 밀쳐 낸다|push|플리펜도와 같은 모양|0|M10 40L34 90L60 14C70 14 66 46 80 44C90 42 90 30 90 16|0|상대를 훨씬 세게 밀쳐 내는 주문은?|
flipendotria|Flipendo Tria|플리펜도 트리아||한층 강한 힘으로 상대를 밀쳐 낸다|push|아래로 내리긋는다||||한층 강한 힘으로 상대를 밀쳐 내는 주문은?|
bombarda|Bombarda|봄바르다|bom-BAR-da|작은 폭발을 일으킨다|blast smash|오른쪽 위에서 짧게 왼쪽 아래로 긋는다 > 오른쪽 아래로 내린다 > 왼쪽으로 가로지른다 > 위로 올려 삼각형을 닫는다|5|M66 8L50 36L80 88L20 88L44 46|1|작은 폭발을 일으키는 주문은?|
bombardamaxima|Bombarda Maxima|봄바르다 막시마||큰 폭발을 일으킨다|blast smash|지팡이를 대상에게 겨눈다||||아주 큰 폭발을 일으키는 주문은?|
confringo|Confringo|콘프링고|con-FRING-go|닿은 것을 폭발시킨다|blast smash|글자 Z 모양|0|M18 16L82 16L18 84L82 84|0|주문에 닿은 것을 폭발시키는 주문은?|
expulso|Expulso|엑스펄소||강한 폭발로 날려 버린다|blast smash push|지팡이를 대상에게 겨눈다||||강한 폭발로 상대나 물건을 날려 버리는 주문은?|
reducto|Reducto|리덕토|re-DUCK-toh|단단한 물건을 부순다|smash blast|왼쪽 위에서 아래로 내린다 > 오른쪽으로 긋는다 > 위로 올린다|6|M22 10L28 84Q54 72 82 84Q74 60 80 34|1|단단한 물건을 산산이 부수는 주문은?|[dig vanish shrink push cut]커다란 바위가 길을 막았습니다. 산산이 부수어야 지나갈 수 있습니다.
fracto|Fracto Strata|프랙토 스트라타||약한 물건을 부순다|smash blast|지팡이를 대상에게 겨눈다||||약한 물건을 부수는 주문은?|
finestra|Finestra|피네스트라||유리를 깨뜨린다|smash blast|지팡이를 튕긴다||||유리창을 깨뜨리는 주문은?|[unlock smash blast push shoot vanish]연기가 찬 방에 갇혔습니다. 유리창을 깨야 나갈 수 있습니다.
everte|Everte Statum|에베르테 스타툼||상대를 뒤로 넘어뜨린다|push|지팡이를 대상에게 겨눈다||||상대를 뒤로 나가떨어지게 하는 주문은?|
oppugno|Oppugno|오퍼그노||불러낸 것들이 상대를 공격하게 한다|attack|지팡이를 대상에게 겨눈다||||불러낸 새 떼가 상대에게 달려들게 하는 주문은?|
waddiwasi|Waddiwasi|와디와시|wah-deh-WAH-see|작은 덩어리를 상대에게 쏘아 보낸다|shoot push|뾰족한 물방울을 뒤집은 모양|0|M72 94C34 80 34 30 62 6C90 34 92 54 78 68|0|껌 같은 덩어리를 상대에게 쏘아 보내는 주문은?|
# guard
protegototalum|Protego Totalum|프로테고 토탈룸||한 구역을 통째로 보호한다|shield camp|지팡이를 들어 올린다||||머무는 구역 전체를 보호막으로 감싸는 주문은?|
protegomaxima|Protego Maxima|프로테고 막시마||거대한 방어막을 친다|shield camp|지팡이를 하늘로 겨눈다||||성 하나를 덮을 만큼 거대한 방어막을 치는 주문은?|
protegohorribilis|Protego Horribilis|프로테고 호리빌리스||강력한 방어막을 친다|shield camp|지팡이를 하늘로 겨눈다||||성을 지킬 때 쓰인, 강력한 방어막을 치는 주문은?|
fiantoduri|Fianto Duri|피안토 듀리||방어 마법을 더 단단하게 한다|shield camp|지팡이를 하늘로 겨눈다||||이미 쳐 둔 방어 마법을 더 단단하게 하는 주문은?|
salviohexia|Salvio Hexia|살비오 헥시아|SAL-vee-oh HEK-see-uh|날아오는 저주를 튕겨 낸다|shield camp|오른쪽 위에서 시작해 시계 반대 방향으로 크게 돈다 > 오른쪽에서 안쪽으로 감아 왼쪽 아래로 간다 > 위로 곧게 올린다 > 오른쪽 아래로 찌른다. 다른 손은 손바닥을 펴 앞으로 내민다|7|M91 31C76 6 4 -8 4 47C4 84 28 93 47 93C72 93 88 84 88 64C88 48 80 44 69 44C56 44 44 56 30 69L32 20L67 71|1|머무는 곳으로 날아오는 저주를 튕겨 내는 주문은?|
caveinimicum|Cave Inimicum|카베 이니미쿰|CAH-vay uh-NIM-i-kuhm|은신처를 적의 눈에서 숨긴다|camp hide|오른쪽으로 불룩한 반원|0|M30 8C80 16 80 84 30 92|0|은신처를 적이 알아보지 못하게 숨기는 주문은?|[shield repel smoke blind confuse]숲에 천막을 쳤습니다. 적이 바로 옆을 지나가도 우리를 보지 못하게 해야 합니다.
repelloinimicum|Repello Inimicum|레펠로 이니미쿰||적을 밀어낸다|repel push shield camp|지팡이를 하늘로 겨눈다||||지키는 곳에 적이 들어오지 못하게 밀어내는 주문은?|
repellomuggletum|Repello Muggletum|레펠로 머글텀||머글이 다가오지 못하게 한다|repel camp|지팡이를 들어 올린다||||머글이 가까이 오지 못하게 하는 주문은?|[shield camp hide push confuse memory smoke sleep control]마법사들이 모인 들판 쪽으로 머글 등산객이 걸어옵니다. 다가오지 못하게 해야 합니다.
araniaexumai|Arania Exumai|아라니아 엑수마이|ah-RAHN-ee-a EX-oo-may|거미를 쫓아낸다|spider|두 봉우리 사이에 원을 넣은 거미 모양|0|M4 90C8 62 14 34 20 12C24 50 40 82 56 84C92 88 88 22 58 22C28 22 26 74 56 78C80 78 84 40 88 12C90 40 94 64 97 90|0|거미를 쫓아내는 주문은?|[@fight @elem @dark @guard @bind @thing]숲에서 커다란 거미 떼가 다가옵니다. 거미에게 쓰는 주문이 필요합니다.
# dark
avadakedavra|Avada Kedavra|아바다 케다브라|a-VAH-dah ke-DAH-vra|상대를 그 자리에서 죽인다|kill|번개 모양. 해리의 흉터와 닮았다|8|M46 8L28 46L74 42L50 94|0|상대를 그 자리에서 죽이는, 용서받지 못할 저주는?|
crucio|Crucio|크루시오|KROO-see-oh|극심한 고통을 준다|pain|오른쪽 위에서 시작한다 > 왼쪽 아래로 긋는다 > 오른쪽 아래로 긋는다 > 왼쪽 아래, 오른쪽 아래로 한 번 더 반복한다|9|M80 10L20 36L81 52L18 70L79 93|1|극심한 고통을 주는, 용서받지 못할 저주는?|
imperio|Imperio|임페리오|im-PEER-ee-oh|상대를 마음대로 조종한다|control|오른쪽 아래에서 시작해 위로 짧게 올린다 > 왼쪽으로 길게 긋는다 > 오른쪽 위로 비스듬히 올린다 > 아래로 곧게 내린다|10|M90 86L90 56L12 56L54 8L54 90|1|상대를 마음대로 조종하는, 용서받지 못할 저주는?|
sectumsempra|Sectumsempra|섹툼셈프라||칼에 베인 듯한 깊은 상처를 낸다|cut|칼처럼 허공을 벤다. 벤 자국이 그대로 상대에게 난다||||칼에 베인 듯한 깊은 상처를 내는 주문은?|
morsmordre|Morsmordre|모스모드레|morz-MOR-druh|하늘에 어둠의 표식을 띄운다|mark|위에서 시작해 왼쪽으로 휘어 내려온다 > 가운데를 지나 오른쪽 아래로 간다 > 아래를 돌아 왼쪽으로 올라온다 > 가운데를 가로질러 오른쪽 위로 끝낸다|7|M56 10C28 14 22 36 40 46C66 56 84 62 80 78C74 96 34 96 32 76C30 62 44 46 82 30|1|하늘에 어둠의 표식을 띄우는 주문은?|
pestis|Pestis Incendium|페스티스 인센디움|PESS-tis in-SEN-dee-um|저주받은 불 피엔드파이어를 일으킨다|fire|왼쪽에서 오른쪽으로 긋는다 > 왼쪽 아래로 짧게 꺾는다 > 다시 오른쪽으로 긋는다 > 위로 높이 올린다|11|M10 52L56 46L38 74L80 64L92 12|1|저주받은 불 ‘피엔드파이어’를 일으키는 주문은?|
# heal
oculusreparo|Oculus Reparo|오큘러스 레파로||부러진 안경을 고친다|fix|안경을 톡 두드린다. 영화에서는 휘두르고 튕긴다||||안경을 고칠 때 쓰는 주문은?|[fix undo]친구가 넘어져 안경다리가 부러지고 렌즈에 금이 갔습니다.
harmonia|Harmonia Nectere Passus|하르모니아 넥테레 파수스||사라지는 캐비닛을 고친다|fix|지팡이를 대상에게 겨눈다||||‘사라지는 캐비닛’을 고칠 때 쓰는 주문은?|
episkey|Episkey|에피스키|eh-PIS-kee|가벼운 상처를 고친다|wound|거의 닫힌 큰 원|0|M56 12A38 38 0 1 1 44 12|0|코피나 터진 입술처럼 가벼운 상처를 고치는 주문은?|[wound bandage bone clean]친구가 문에 부딪혀 코피가 조금 납니다.
vulnera|Vulnera Sanentur|불네라 사넨투르|VUL-ner-ah sah-NEN-tour|깊은 상처를 아물게 한다|wound|큰 원에 작은 고리 세 개가 달린 모양. 상처 위를 지팡이로 따라 짚는 동작으로도 알려져 있다|0|M62 10C88 16 94 46 84 68C74 58 64 70 74 76C84 78 86 70 82 72C70 96 40 96 26 78C38 78 36 64 26 68C18 74 26 82 28 80C12 62 8 48 12 36C24 42 26 28 16 26C10 30 10 38 14 40C16 22 28 10 44 8|0|깊이 베인 상처를 아물게 하는 주문은?|
ferula|Ferula|페룰라|fer-ROOL-lah|붕대와 부목을 감는다|wound bandage|깊게 내려갔다가 둥글게 넘는 h 모양|0|M18 6L24 60C30 100 46 94 52 70C60 44 78 50 88 92|0|다친 곳에 붕대와 부목을 감는 주문은?|[wound bone rope]친구가 다리를 다쳤습니다. 우선 부목을 대고 붕대를 감아야 합니다.
rennervate|Rennervate|레너베이트||기절한 사람을 깨운다|wake|지팡이를 상대의 가슴에 겨눈다||||기절한 사람을 깨우는 주문은?|[undo wound water]친구가 기절 주문을 맞고 쓰러졌습니다. 정신이 들게 해야 합니다.
anapneo|Anapneo|아나프니오||막힌 목을 뚫어 준다|choke|지팡이를 대상에게 겨눈다||||목에 음식이 걸린 사람을 살리는 주문은?|[wound undo vanish pull shrink push release]급하게 먹던 친구가 목에 음식이 걸려 숨을 못 쉽니다.
brackium|Brackium Emendo|브라키움 이멘도||부러진 뼈를 붙이려던 주문. 록허트가 쓰자 뼈가 사라졌다|bone wound|지팡이를 대상에게 겨눈다||||록허트가 부러진 팔을 고치겠다며 외쳤다가 뼈를 없애 버린 주문은?|
scourgify|Scourgify|스커지파이|SKUR-ji-fy|더러운 것을 깨끗이 닦는다|clean|오른쪽 위에서 시작한다 > 왼쪽으로 휘었다가 가운데를 지난다 > 왼쪽 아래로 끝낸다. 글자 S와 같다|12|M74 18C42 0 20 34 48 48C80 62 72 96 26 82|1|더러워진 것을 깨끗이 닦는 주문은?|[clean water vanish]교실 바닥이 온통 진흙투성이입니다. 선생님이 오시기 전에 닦아야 합니다.
tergeo|Tergeo|테르지오|ter-GEE-oh|피나 먼지를 닦아 낸다|clean|왼쪽에서 오른쪽으로 긋는다 > 위로 고리를 돌아 왼쪽으로 돌아온다 > 아래로 곧게 내린다|13|M14 46C52 46 90 44 88 24C84 4 40 8 38 42L38 94|1|피나 먼지를 말끔히 닦아 내는 주문은?|
skurge|Skurge|스커지||유령이 남긴 끈적한 흔적을 씻어 낸다|clean|세 잎 클로버 모양|14|M62 40C90 28 104 46 96 62C88 76 72 72 60 62C58 90 44 100 28 94C10 84 14 66 34 50C12 36 8 18 26 8C46 0 58 14 62 38|0|유령이 남긴 끈적한 흔적을 씻어 내는 주문은?|[clean vanish water]유령이 지나간 복도에 끈적한 것이 잔뜩 묻어 있습니다.
# move
accio|Accio|아씨오|AH-kee-oh|멀리 있는 물건을 불러온다|pull|왼쪽 아래에서 시작한다 > 위로 둥근 무지개를 그린다 > 오른쪽 아래에서 끝낸다|5|M12 78C16 14 84 14 88 78|1|멀리 있는 물건을 내 손으로 불러오는 주문은?|[pull float move]이불 속에 누웠는데 책이 방 건너편 책상에 있습니다. 일어나지 않고 가져오고 싶습니다.
carperetractum|Carpe Retractum|카르페 리트랙텀||대상을 끌어당기거나 그쪽으로 끌려간다|pull|V자를 그린다||||대상을 끌어당기거나 내가 그쪽으로 끌려가는 주문은?|
depulso|Depulso|디펄소|de-PUHL-so|물건을 멀리 밀어낸다|push|넓은 U자 모양|0|M10 24C18 90 82 90 90 24|0|물건을 멀리 밀어내는 주문은?|
levioso|Levioso|레비오소||물건을 띄운다|float|대상을 톡 두드린다||||결투에서 상대나 물건을 공중에 띄우는 주문은?|
mobiliarbus|Mobiliarbus|모빌리아르부스|mo-bil-lee-AR-bus|나무로 된 것을 띄워 옮긴다|float move|짧게 내렸다 올린 뒤 길게 내려오는 모양|0|M74 8L46 48C44 28 48 6 38 6C18 16 18 76 36 92C48 98 62 88 76 82|0|나무로 된 것을 띄워 옮기는 주문은?|
mobilicorpus|Mobilicorpus|모빌리코르푸스|moh-bil-lee-COR-pus|사람의 몸을 띄워 옮긴다|float move|글자 t처럼 가로획에서 돌아 내려오는 모양|0|M72 44L46 44C44 28 46 6 36 6C16 16 16 76 34 92C46 98 62 90 76 86|0|정신을 잃은 사람의 몸을 띄워 옮기는 주문은?|[float move wake pull]쓰러진 사람을 손대지 않고 병동까지 띄워서 옮겨야 합니다.
piertotum|Piertotum Locomotor|피에르토툼 로코모토르||석상과 갑옷을 움직이게 한다|move animate|지팡이를 높이 든다. 여럿을 움직일 때는 휘두른다||||성의 석상과 갑옷을 깨워 움직이게 하는 주문은?|[move animate attack]적이 성으로 몰려옵니다. 복도에 선 석상과 갑옷이 함께 싸워 주면 좋겠습니다.
ascendio|Ascendio|아센디오|ah-SEN-dee-oh|자기 몸을 위로 솟구치게 한다|rise|가운데에서 시작한다 > 시계 방향으로 작은 원을 돈다 > 왼쪽에서 위로 곧게 올린다|15|M50 46A22 22 0 1 1 28 68L30 8|1|자기 몸을 위로 솟구치게 하는 주문은?|[rise float pull bubble choke]깊은 호수 바닥에 있습니다. 숨이 차기 전에 단숨에 물 위로 솟구쳐야 합니다.
alarte|Alarte Ascendare|알라르테 아센다레||대상을 위로 쏘아 올린다|rise|지팡이를 크게 휘두른다||||대상을 공중으로 쏘아 올리는 주문은?|
descendo|Descendo|디센도|deh-SEHN-doh|물건을 아래로 내린다|lower|가운데에서 시작한다 > 시계 반대 방향으로 작은 원을 돈다 > 왼쪽에서 아래로 곧게 내린다. 아센디오를 뒤집은 동작이다|15|M54 58A24 24 0 1 0 30 34L32 94|1|위에 있는 물건을 아래로 내리는 주문은?|[pull float move sink]다락으로 가는 사다리가 천장에 붙어 있습니다. 아래로 내려야 합니다.
# find
colloportus|Colloportus|콜로포르투스|cull-low-PORE-tus|문을 잠근다|lock|열쇠처럼 각지게 꺾이는 모양|16|M8 22L88 22L88 48L34 48L34 88|0|문을 마법으로 잠그는 주문은?|[shield repel camp stone]누가 쫓아옵니다. 방으로 들어와 문을 닫았는데 열쇠가 없습니다.
cistem|Cistem Aperio|시스템 아페리오|SEES-tem a-PAIR-ee-oh|상자와 궤짝을 연다|unlock|위에서 시작해 글자 C를 그린다 > 떼지 않고 위로 올라간다 > 글자 V를 이어 그린다|17|M40 20C8 8 -2 70 32 74C48 74 56 50 62 32L78 86L92 12|1|상자나 궤짝을 여는 주문은?|
dissendium|Dissendium|디센디움||외눈 마녀상의 비밀 통로를 연다|unlock|지팡이로 대상을 두드린다||||외눈 마녀상의 비밀 통로를 여는 주문은?|[unlock smash blast animate move]외눈 마녀 석상 뒤에 비밀 통로가 있다고 합니다. 석상을 두드리며 외울 말이 필요합니다.
specialis|Specialis Revelio|스페시알리스 레벨리오|spe-see-AL-is reh-VEL-ee-oh|물건이나 약에 걸린 마법을 드러낸다|reveal|안쪽 오른편에서 시작해 S자로 내려온다 > 아래에서 왼쪽으로 돈다 > S자를 감싸며 시계 방향으로 올라간다 > 오른쪽에서 아래로 끝낸다. 위키에는 톡톡 두드리는 동작도 적혀 있다|15|M64 30C50 16 28 26 36 42C44 54 78 52 72 76C66 96 18 94 14 54C12 22 36 8 56 10C78 12 88 28 88 48|1|물건이나 약에 어떤 마법이 걸렸는지 드러내는 주문은?|
homenum|Homenum Revelio|호메넘 레벨리오|hoh-MUN-num reh-VEH-lee-oh|숨어 있는 사람을 드러낸다|reveal|뿔 달린 머리처럼 원을 거쳐 올라가는 모양|0|M12 6L38 48C14 66 20 94 50 94C80 94 86 66 62 48L88 6|0|숨어 있는 사람을 드러내는 주문은?|[reveal light mind]빈집인 줄 알았는데 인기척이 납니다. 누가 숨어 있는지 알아내야 합니다.
aparecium|Aparecium|아파레시움|AH-par-EH-see-um|보이지 않는 글씨를 드러낸다|reveal|글씨를 흘려 쓰듯 이어지는 물결|8|M6 60C20 30 30 32 30 60C40 30 48 34 46 60C56 32 64 36 62 58C72 44 78 50 94 54|0|투명 잉크로 쓴 글씨를 보이게 하는 주문은?|[reveal light write fire burn undo]편지가 텅 비어 있습니다. 투명 잉크로 쓴 것 같습니다.
apparevestigium|Appare Vestigium|아파레 베스티지움|ah-PAR-ay ves-TEE-jee-um|마법의 흔적과 발자국을 드러낸다|reveal|원 두 개가 겹치도록 크게 도는 모양|0|M30 8L62 8C104 14 106 84 60 90C24 92 14 44 48 32C80 28 84 84 50 90C0 94 -4 26 42 20|0|마법의 흔적과 발자국을 드러내는 주문은?|[reveal light compass]도둑맞은 방입니다. 바닥에 남은 발자국과 마법의 흔적을 찾아야 합니다.
pointme|Point Me|포인트 미|POINT ME|지팡이가 북쪽을 가리키게 한다|compass|아래에서 왼쪽 위로 긋는다 > 꼭대기로 올라간다 > 오른쪽을 돌아 아래로 온다 > 가운데로 곧게 올린다. 소설에서는 손바닥에 지팡이를 눕혀 놓는다|7|M44 86L10 52L50 10L90 52L52 94L52 34|1|지팡이가 북쪽을 가리키게 하는 주문은?|[spark green light]안개 낀 미로에서 방향을 잃었습니다. 어느 쪽이 북쪽인지 알아야 합니다.
priorincantato|Prior Incantato|프라이어 인칸타토||지팡이가 마지막에 쓴 주문을 보여 준다|reveal history|지팡이 끝을 상대 지팡이 끝에 맞댄다||||지팡이가 마지막에 쓴 주문을 보여 주는 주문은?|[reveal mind]주운 지팡이가 나쁜 일에 쓰인 것 같습니다. 마지막에 쓴 주문을 알아내야 합니다.
partis|Partis Temporus|파르티스 템포러스||불길을 잠시 갈라 길을 낸다|path|지팡이를 대상에게 겨눈다||||불길을 잠시 갈라 지나갈 길을 내는 주문은?|[water ice wind undo storm]불길이 앞을 가로막았습니다. 불을 끄지 않고 잠깐 갈라서 지나가야 합니다.
# change
avis|Avis|아비스|AH-viss|새 떼를 불러낸다|bird|왼쪽에서 시작한다 > 아치를 하나 그린다 > 바로 이어 아치를 하나 더 그린다. 날개 모양이다|6|M10 66C14 18 46 18 50 66C54 18 86 18 90 66|1|지팡이에서 새 떼를 불러내는 주문은?|
serpensortia|Serpensortia|세르펜소르티아|ser-pen-SOR-she-uh|살아 있는 뱀을 불러낸다|snake|아주 살짝 휜 세로선|0|M52 6C46 36 46 64 52 94|0|지팡이에서 살아 있는 뱀을 불러내는 주문은?|
orchideous|Orchideous|오키데우스|or-KID-ee-us|꽃다발을 피워 낸다|flower|줄기에서 올라가 꽃송이를 도는 모양|0|M50 94L50 50C88 50 92 8 50 8C8 8 8 62 50 62L82 62|0|지팡이 끝에서 꽃다발을 피워 내는 주문은?|[flower plant pull]친구의 생일인데 꽃을 준비하지 못했습니다. 지팡이로 꽃다발을 만들려고 합니다.
ectomatic|Ectomatic|엑토매틱||엑토플라즘을 만든다|ecto|던지는 동작을 한다||||유령과 관계있는 물질 ‘엑토플라즘’을 만드는 주문은?|
felixempra|Felixempra|펠릭셈프라||행운의 약 펠릭스 펠리시스를 완성한다|potion|8자를 그린다||||행운의 약 ‘펠릭스 펠리시스’를 완성하는 주문은?|
avifors|Avifors|아비포르스|AH-vi-fors|물건을 새로 바꾼다|bird|고리를 돌고 새처럼 날갯짓하는 모양|0|M8 78C30 66 44 40 36 22C28 14 18 30 24 52C32 82 52 80 60 66C66 52 70 72 74 78C78 60 86 58 94 62|0|물건을 새로 바꾸는 주문은?|
felifors|Felifors|펠리포르스|FEE-li-forz|고양이를 솥으로 바꾼다|cat|솥 모양을 그리고 안쪽으로 꺾어 드는 모양|0|M8 16C14 102 88 102 92 16L50 16L50 46|0|고양이를 솥으로 바꾸는 주문은?|
strigiforma|Strigiforma|스트리지포르마|stri-jee-FORE-mah|부엉이를 오페라글라스로 바꾼다|owl|고리 두 개를 이은 안경 모양|0|M4 74C30 66 40 46 36 32C30 16 18 26 22 48C26 74 50 74 62 64C78 48 82 34 74 26C64 20 58 36 64 54C70 74 84 74 96 74|0|부엉이를 오페라글라스로 바꾸는 주문은?|
veraverto|Vera Verto|베라 베르토|vair-uh VAIR-toh|동물을 물잔으로 바꾼다|goblet|크게 솟고 한 번 꺼졌다가 다시 솟는 모양. 위키 설명으로는 동물을 세 번 두드린 뒤 겨눈다|0|M4 92C20 50 40 22 60 20C72 18 62 78 76 76C88 72 82 14 97 14|0|동물을 물잔으로 바꾸는 주문은?|
ducklifors|Ducklifors|더클리포르스||대상을 오리로 바꾼다|bird|아래로 내리긋는다||||대상을 오리로 바꾸는 주문은?|
draconifors|Draconifors|드라코니포르스||대상을 용으로 바꾼다|dragon|대상을 향해 긋는다||||대상을 용으로 바꾸는 주문은?|
lapifors|Lapifors|라피포르스||대상을 토끼로 바꾼다|rabbit|지팡이를 대상에게 겨눈다||||대상을 토끼로 바꾸는 주문은?|
flintifors|Flintifors|플린티포르스||대상을 성냥갑으로 바꾼다|match|지팡이를 왼쪽으로 든다||||대상을 성냥갑으로 바꾸는 주문은?|
herbifors|Herbifors|허비포르스||대상을 꽃으로 바꾼다|flower plant|지팡이를 대상에게 겨눈다||||대상을 꽃으로 바꾸는 주문은?|
snufflifors|Snufflifors|스너플리포르스||책 같은 물건을 쥐로 바꾼다|mouse|지팡이를 대상에게 겨눈다||||책 같은 물건을 쥐로 바꾸는 주문은?|
piscifors|Piscifors|피시포르스||대상을 물고기로 바꾼다|fish|지팡이를 대상에게 겨눈다||||대상을 물고기로 바꾸는 주문은?|
pullus|Pullus|풀루스||대상을 닭으로 바꾼다|bird|지팡이를 대상에게 겨눈다||||대상을 닭으로 바꾸는 주문은?|
vermiculus|Vermiculus|버미큘러스||대상을 벌레로 바꾼다|bug|지팡이를 대상에게 겨눈다||||대상을 벌레로 바꾸는 주문은?|
# thing
engorgio|Engorgio|엔고르지오|en-GOR-gee-oh|물건을 크게 부풀린다|grow|왼쪽 위에서 시작한다 > 오른쪽 가운데로 내린다 > 왼쪽 아래로 내린다|6|M26 12L80 50L26 88|1|물건을 크게 부풀리는 주문은?|[grow plant copy]파티 손님은 서른 명인데 케이크가 손바닥만 합니다. 크게 키워야 합니다.
reducio|Reducio|리듀시오|ruh-DOO-see-oh|물건을 작게 줄인다|shrink|오른쪽 아래에서 시작한다 > 왼쪽 가운데로 올린다 > 오른쪽 위로 올린다. 엔고르지오와 반대다|18|M74 88L22 50L74 12|1|커다란 물건을 작게 줄이는 주문은?|[shrink vanish pack fold]가구를 주머니에 넣어 옮기려면 아주 작게 줄여야 합니다.
diminuendo|Diminuendo|디미뉴엔도|dim-IN-you-end-oh|사람과 물건을 작게 한다|shrink|갈수록 폭이 좁아지며 내려오는 모양|0|M12 10L70 14C100 22 84 32 60 36C28 42 30 60 52 62C74 64 62 80 58 94|0|사람이나 물건을 작게 하는 주문은?|
inflatus|Inflatus|인플라투스|in-FLAY-tus|물건을 풍선처럼 부풀린다|grow|높은 아치 모양|0|M20 90C26 -16 74 -16 80 90|0|물건을 풍선처럼 부풀리는 주문은?|
colovaria|Colovaria|콜로바리아|co-loh-VA-ree-ah|물건의 색을 바꾼다|color|왼쪽 아래와 오른쪽 위를 잇는 느슨한 S자|0|M22 92C26 62 44 56 58 50C72 42 76 28 78 8|0|물건의 색을 바꾸는 주문은?|[color]빨간 망토를 파란색으로 바꾸고 싶습니다.
duro|Duro|듀로|DYOO-roh|물건을 돌로 굳힌다|stone|글자 D 모양|19|M28 92L28 10C96 8 90 90 44 90|0|물건을 돌로 굳히는 주문은?|
spongify|Spongify|스펀지파이|SPUN-ji-fye|물건을 푹신하게 한다|soft|몽글몽글한 봉우리 세 개를 지나 내려오는 모양|0|M10 56C12 12 30 10 38 32C46 8 60 12 62 32C74 2 96 12 90 36C88 58 80 72 70 86|0|딱딱한 것을 푹신하게 만드는 주문은?|[slow float rise]높은 담에서 뛰어내려야 합니다. 딱딱한 바닥을 푹신하게 만들어 두려고 합니다.
geminio|Geminio|제미니오||물건을 똑같이 복제한다|copy|대상을 향해 튕긴다||||물건을 똑같이 하나 더 만드는 주문은?|[copy]진짜 목걸이를 가져가면서 똑같은 가짜를 그 자리에 두려고 합니다.
herbivicus|Herbivicus|허비비쿠스|her-BIV-i-cuss|식물을 빠르게 자라게 한다|plant grow|왼쪽 위에서 아래로 곧게 내린다 > 같은 길을 되짚어 올라온다 > 오른쪽으로 둥글게 넘겨 아래로 끝낸다. 글자 h와 같다|15|M28 8L28 92C28 50 40 42 54 42C72 42 76 60 76 92|1|식물을 빠르게 자라게 하는 주문은?|[plant grow flower water light]온실의 새싹을 오늘 안에 다 키워야 합니다.
evanesco|Evanesco|에바네스코|ev-an-ES-ko|물건을 사라지게 한다|vanish|점점 넓어지며 내려오는 구불구불한 모양|0|M44 6C40 40 76 22 74 40C70 52 14 56 16 66C24 78 96 66 96 84C94 92 40 90 6 94|0|물건을 사라지게 하는 주문은?|[vanish clean shrink sink water]쏟아진 마법약을 흔적도 없이 사라지게 해야 합니다.
evanesce|Evanesce|에바네스||물건을 감쪽같이 없앤다|vanish|지팡이를 대상에게 겨눈다||||물건을 감쪽같이 없애는 주문은?|
deletrius|Deletrius|델레트리우스|de-LEE-tree-us|물건이나 잔상을 지워 없앤다|vanish|모서리가 둥근 네모|0|M36 12C70 6 86 10 88 30C92 90 84 90 50 90C14 90 14 80 14 50C14 34 16 26 20 18|0|주문이 남긴 잔상을 지워 없애는 주문은?|
defodio|Defodio|디포디오|deh-FOH-dee-oh|땅이나 돌을 파낸다|dig smash|계단처럼 두 번 꺾어 올라가는 모양|19|M22 94L22 56C22 48 26 48 34 48L72 48C80 48 80 44 80 36L80 6|0|땅이나 돌을 파내는 주문은?|[dig smash blast vanish pull float rise]보물 상자가 땅속 깊이 묻혀 있는데 삽이 없습니다.
deprimo|Deprimo|디프리모|deh-PREEM-oh|바닥에 구멍을 뚫는다|dig smash blast|옆으로 누운 고리를 돌아 나오는 모양|0|M84 94C72 84 72 60 72 40C72 14 60 12 30 14C4 16 6 56 30 58C50 62 80 56 96 52|0|발밑 바닥에 구멍을 뚫는 주문은?|
orbis|Orbis|오르비스||대상을 땅속으로 빨아들인다|sink|지팡이를 대상에게 겨눈다||||대상을 땅속으로 빨아들이는 주문은?|
diffindo|Diffindo|디핀도|deef-IN-doe|물건을 가르거나 자른다|cut|짧게 솟았다가 길게 베어 내리고 다시 올리는 모양|0|M12 40C22 22 30 14 44 10L54 90C70 84 82 74 90 58|0|천이나 종이를 가르고 자르는 주문은?|[cut smash release burn fire unlock undo vanish]단단히 묶인 소포를 풀어야 하는데 가위가 없습니다.
impervius|Impervius|임페르비우스|im-PUR-vee-us|물과 먼지가 묻지 않게 한다|proof|낮은 아치를 지나 위로 곧게 올리는 모양|0|M6 86C28 56 66 60 82 88L82 8|0|물과 먼지가 묻지 않게 하는 주문은?|[proof clean shield undo wind storm]비가 쏟아지는데 안경에 빗방울이 맺혀 앞이 보이지 않습니다.
pack|Pack|팩|PACK|짐을 가방에 싼다|pack|오르내리기를 되풀이하는 모양|0|M6 92L26 22C30 6 38 10 40 22L42 78C46 90 56 88 56 76L56 50C58 44 72 44 74 50L76 80C80 90 92 88 92 76L92 6|0|짐을 가방에 싸 주는 주문은?|[pack pull shrink clean vanish move float]기차 시간이 다 됐는데 방에 옷과 책이 널려 있습니다.
erecto|Erecto|이렉토||천막 같은 것을 세운다|build|지팡이를 대상에게 겨눈다||||천막 같은 것을 순식간에 세우는 주문은?|[camp shield rise grow move float fix]해가 지는데 천막이 아직 접혀 있습니다.
# bind
petrificus|Petrificus Totalus|페트리피쿠스 토탈루스|pe-TRI-fi-cus to-TAH-lus|온몸을 굳게 한다|freeze|왼쪽에 갈고리, 오른쪽에 꺾인 선이 이어진 모양|16|M28 26C4 34 8 78 30 76C52 74 44 52 48 46C52 40 60 40 88 40L88 66|0|상대의 온몸을 굳게 하는 주문은?|
petrificustria|Petrificus Totalus Tria|페트리피쿠스 토탈루스 트리아||여러 명을 한꺼번에 굳힌다|freeze|위로 휘두른다 > 아래로 튕긴다||||여러 명을 한꺼번에 굳히는 주문은?|
immobulus|Immobulus|이모불루스|ih-MOH-byoo-luhs|움직임을 멈추게 한다|freeze slow|모래시계 위쪽처럼 X 위에 뚜껑을 덮은 모양|0|M20 90L80 14L20 14L80 90|0|날아다니는 것들의 움직임을 멈추게 하는 주문은?|
impedimenta|Impedimenta|임페디멘타|im-PED-i-MEN-ta|상대의 움직임을 막는다|freeze slow|가로로 한 번 긋는 모양|19|M8 46C34 56 66 56 92 46|0|달려드는 상대의 움직임을 막는 주문은?|
incarcerous|Incarcerous|인카서러스|in-KAR-ser-us|밧줄로 묶는다|rope|밧줄 매듭 모양|0|M6 82C34 50 40 36 58 20C84 4 96 40 80 56C60 72 14 64 14 38C14 10 42 8 56 28C70 52 78 74 96 76|0|밧줄을 만들어 상대를 묶는 주문은?|
brachiabindo|Brachiabindo|브라키아빈도|brah-kee-ah-BIND-do|팔다리를 묶는다|rope|소용돌이로 감아 들어갔다가 아래로 빠지는 모양|0|M20 8C70 4 94 24 88 52C80 88 16 84 14 50C14 14 70 18 66 48C62 68 30 64 34 44C40 26 60 42 54 62L44 94|0|상대의 팔다리를 묶는 주문은?|
fulgari|Fulgari|풀가리|FULL-gar-ee|빛나는 끈으로 두 팔을 묶는다|rope|가로로 가며 아래 고리와 위 고리를 하나씩 도는 모양|0|M4 48L40 48C56 50 56 80 42 80C28 80 28 50 44 48L66 48C82 46 82 16 68 16C54 16 54 46 70 48L96 48|0|빛나는 끈으로 두 팔을 묶는 주문은?|
locomotormortis|Locomotor Mortis|로코모토르 모르티스|LOH-koh-moh-tor MOR-tis|두 다리를 붙여 버린다|legs|다리와 발처럼 내려와 꺾이는 모양|16|M48 8C52 40 54 56 46 58C24 62 16 60 16 72C16 88 20 86 86 84|0|두 다리를 딱 붙여 걷지 못하게 하는 주문은?|
colloshoo|Colloshoo|콜로슈|CAWL-low-shoo|신발을 바닥에 붙인다|shoe legs|신발 밑창처럼 내려와 돌아드는 모양|16|M12 8C12 70 14 84 26 84L76 86C94 80 96 44 82 40L48 36|0|상대의 신발을 바닥에 붙이는 주문은?|
ebublio|Ebublio|이버블리오|ee-BUB-leo|상대를 커다란 거품에 가둔다|bubble|가운데에서 오른쪽으로 긋는다 > 시계 반대 방향으로 위와 왼쪽을 돈다 > 오른쪽 아래에서 끝낸다. 글자 e와 같다|5|M50 50L88 48C84 0 12 0 12 52C12 92 52 96 76 78|1|상대를 커다란 거품에 가두는 주문은?|
levicorpus|Levicorpus|레비코르푸스|leh-vee-COR-pus|발목을 잡아 거꾸로 매단다|hang float|왼쪽으로 휘어 내려와 아래에서 되감는 모양|0|M70 6C48 22 34 36 34 50C34 74 84 56 88 76C88 90 70 88 18 88|0|상대를 발목부터 거꾸로 매다는 주문은?|
obscuro|Obscuro|옵스큐로|ob-SKOO-roh|눈가리개를 씌운다|blind|눈을 감싸듯 돌고 비스듬히 가르는 모양|0|M36 10C0 14 2 60 36 66C76 72 100 50 90 28C80 14 64 14 58 18C46 34 32 64 14 86|0|상대에게 눈가리개를 씌우는 주문은?|[smoke vanish freeze hide camp confuse sleep dark]벽에 걸린 초상화가 우리를 지켜봅니다. 초상화의 눈을 가려야 합니다.
# mind
obliviate|Obliviate|오블리비아테|oh-BLI-vee-ate|기억을 지운다|memory|말풍선처럼 둥글고 아래에 꼬리가 있는 모양|8|M50 92L44 70C6 74 2 18 42 12C90 4 106 64 64 70L66 86|0|상대의 기억을 지우는 주문은?|[memory confuse sleep control]머글이 용을 보고 말았습니다. 본 것을 잊게 해야 합니다.
confundo|Confundo|콘푼도|con-FUN-doe|상대를 혼란스럽게 한다|confuse|오른쪽 아래로 내려왔다가 왼쪽으로 꺾는 모양|0|M40 8L78 70C84 86 78 88 68 88L14 88|0|상대를 혼란스럽게 하는 주문은?|
somnium|Somnium|솜니움||상대를 잠시 잠들게 한다|sleep|코 고는 소리 Z를 이어 쓴 모양|0|M6 12C50 8 56 10 46 22L30 40C28 44 30 44 40 44L72 42C80 42 80 46 74 54L54 76C50 84 54 84 96 80|0|상대를 잠시 잠들게 하는 주문은?|
legilimens|Legilimens|레질리먼스|leh-JILL-ih-mens|상대의 마음을 들여다본다|mind|그릇 모양을 그린 뒤 가운데를 세로로 가르는 모양|0|M14 20C18 2 34 10 28 28C10 60 24 76 48 74C76 72 90 40 72 8C62 18 56 12 44 8C34 40 40 74 48 96|0|상대의 마음과 기억을 들여다보는 주문은?|
# prank
tarantallegra|Tarantallegra|타란탈레그라|ta-RON-ta-LEG-gra|다리가 멋대로 춤추게 한다|dance|왼쪽 위에서 시작한다 > 작은 반원을 그리며 가운데로 올라온다 > 더 큰 반원을 그리며 오른쪽 위로 끝낸다|20|M12 34C16 78 42 78 50 44C56 88 88 88 88 18|1|상대의 다리가 멋대로 춤추게 하는 주문은?|
rictusempra|Rictusempra|릭투셈프라|ric-tuh-SEM-pra|웃음이 멈추지 않게 간지럽힌다|tickle|깃털이나 나뭇잎 모양|16|M6 70C30 70 28 34 54 30L94 36C80 60 56 82 40 76C34 66 48 56 58 52|0|상대가 웃음을 멈추지 못하게 간지럽히는 주문은?|
titillando|Titillando|티틸란도|ti-tee-LAN-do|간지럼을 태운다|tickle|왼쪽 아래에서 위로 올린다 > 오른쪽 위를 둥글게 돈다 > 왼쪽 아래로 돌아온다|21|M10 92C30 80 36 40 56 22C72 6 96 14 88 34C80 58 56 74 34 78|1|상대에게 간지럼을 태우는 주문은?|
furnunculus|Furnunculus|퍼넌큘러스|fur-NUN-kyoo-lus|온몸에 종기가 나게 한다|boil|위에서 시작한다 > 오른쪽으로 불룩하게 나온다 > 다시 들어와 아래로 끝낸다|21|M36 6C36 34 70 26 72 50C70 72 38 66 36 94|1|온몸에 종기가 나게 하는 주문은?|
locomotorwibbly|Locomotor Wibbly|로코모토르 위블리|LOH-koh-moh-tor WIB-lee|다리가 젤리처럼 후들거리게 한다|legs dance|왼쪽 아래에서 시작해 구불구불 올라간다 > 위를 가로질러 오른쪽으로 간다 > 구불구불 내려와 오른쪽 아래에서 끝낸다|21|M22 90C44 90 44 72 26 70C8 66 10 50 28 50C46 50 44 34 28 32C14 30 16 12 34 12L66 12C84 12 86 30 72 32C56 34 54 50 72 50C90 50 92 66 74 70C56 72 56 90 78 90|1|다리가 젤리처럼 후들거리게 하는 주문은?|
densaugeo|Densaugeo|덴소지오|den-SAU-jee-oh|앞니를 길게 자라게 한다|teeth|이빨처럼 꺾여 내려오는 모양|0|M74 6C76 30 62 24 36 48C30 60 34 76 36 94|0|앞니가 길게 자라게 하는 주문은?|
slugulus|Slugulus Eructo|슬러귤러스 이럭토|slug-YOU-lus eh-RUCK-toe|민달팽이를 토하게 한다|slug|기울어진 네모를 거의 닫는 모양|0|M88 8L20 34L20 88C20 92 24 92 30 90L78 70C84 66 84 64 84 56L84 26|0|상대가 민달팽이를 토하게 하는 주문은?|
mucus|Mucus ad Nauseam|뮤쿠스 아드 노시엄|MYOO-kus ahd NAW-zee-um|지독한 코감기에 걸리게 한다|cold|크게 한 번 솟았다가 흘러내리는 모양|0|M10 40L22 86L36 12C46 44 56 40 68 38C68 64 80 70 96 64|0|지독한 코감기에 걸리게 하는 주문은?|
mucustria|Mucus ad Nauseam Tria|뮤쿠스 아드 노시엄 트리아||코감기를 더 심하게 한다|cold|앞으로 호를 그린다||||이미 걸린 코감기를 더 심하게 하는 주문은?|
melofors|Melofors|멜로포르스|MEL-oh-fors|머리에 호박을 씌운다|pumpkin|초승달에 물결 테두리를 단 모양|0|M56 94C4 84 0 20 48 10C30 22 28 40 40 42C48 44 52 38 52 34C52 44 66 44 68 34C70 46 92 42 88 26C86 14 80 10 70 10|0|상대의 머리에 호박을 씌우는 주문은?|
anteoculatia|Anteoculatia|안테오쿨라티아|an-tee-oh-kyoo-LAY-chee-ah|머리에 사슴뿔이 나게 한다|antler|올라가 끝을 돌돌 마는 뿔 모양|0|M8 90C40 90 44 40 62 18C74 2 96 12 90 28C86 42 68 38 72 26|0|머리에 사슴뿔이 나게 하는 주문은?|
engorgioskullus|Engorgio Skullus|엔고르지오 스컬러스||상대의 머리를 부풀린다|grow head|지팡이를 대상에게 겨눈다||||상대의 머리만 크게 부풀리는 주문은?|
langlock|Langlock|랭록|LANG-lock|혀를 입천장에 붙인다|mute|길쭉한 고리 하나를 도는 모양|0|M10 74C40 78 78 46 80 20C76 0 48 40 46 94|0|혀를 입천장에 붙여 버리는 주문은?|
mimblewimble|Mimblewimble|밈블윔블|MIM-bull-wim-bull|혀를 묶어 말을 못 하게 한다|mute|왼쪽 위에서 시작해 왼쪽으로 휘어 내린다 > 물결처럼 오른쪽으로 올라간다 > 오른쪽에서 되감아 왼쪽으로 끝낸다|15|M30 20C0 40 14 74 40 64C58 56 64 34 82 44C98 56 88 80 62 80|1|혀를 묶어 말을 못 하게 하는 주문은?|
oscausi|Oscausi|오스카우시||입을 없애 버린다|mute|지팡이를 대상에게 겨눈다||||상대의 입을 아예 없애 버리는 주문은?|
entomorphis|Entomorphis|엔토모르피스|en-toh-MOR-fis|상대를 잠시 벌레처럼 만든다|bug|벌레 다리처럼 거푸 꺾이는 모양|0|M10 92C16 50 30 20 52 10C46 30 32 60 30 86C36 60 56 24 78 14C70 40 56 56 50 80C60 86 80 84 96 82|0|상대를 잠시 벌레처럼 만드는 주문은?|
peskipiksi|Peskipiksi Pesternomi|페스키픽시 페스터노미||록허트가 픽시를 쫓으려고 외친 주문. 효과가 없었다|nonsense|지팡이를 네 번 휘두른다||||록허트가 픽시 떼를 쫓으려고 외쳤지만 효과가 없었던 주문은?|
eyeofrabbit|Eye of rabbit, harp string hum, turn this water into rum|아이 오브 래빗, 하프 스트링 험, 턴 디스 워터 인투 럼||셰이머스가 물을 럼주로 바꾸려고 외운 주문. 연한 차가 되거나 폭발했다|nonsense|지팡이를 세 번 휘두른다||||셰이머스가 물을 럼주로 바꾸려고 외웠다가 폭발을 일으킨 주문은?|
sunshine|Sunshine, daisies, butter mellow, turn this stupid, fat rat yellow|선샤인, 데이지스, 버터 멜로, 턴 디스 스투피드 팻 랫 옐로||론이 쥐를 노랗게 만들려고 외운 주문. 효과가 없었다|nonsense color|지팡이를 휘두른다||||론이 쥐를 노랗게 만들려고 외웠지만 효과가 없었던 주문은?|
# undo
nox|Nox|녹스|NOKSS|루모스로 켠 불을 끈다|dark|파도가 말려드는 모양. 크게 솟았다가 안으로 말린다|16|M6 88C18 44 44 16 88 36C40 30 34 90 94 84|0|지팡이 끝에 켜 둔 불을 끄는 주문은?|[undo hush blind smoke]루모스를 켜고 살금살금 걷는데 발소리가 다가옵니다. 불빛부터 꺼야 합니다.
quietus|Quietus|콰이어투스||크게 키운 목소리를 되돌린다|hush sound mute|지팡이를 대상에게 겨눈다||||크게 키운 목소리를 원래대로 되돌리는 주문은?|
surgito|Surgito|수르지토|SUR-jee-toh|사람에게 걸린 마법을 풀어 낸다|undo|곧게 내려와 소용돌이로 감는 모양|0|M62 4L62 74C62 98 22 98 22 72C22 50 78 46 78 68C78 86 46 86 48 70|0|사람에게 걸린 마법을 풀어 내는 주문은?|
liberacorpus|Liberacorpus|리베라코르푸스||거꾸로 매달린 사람을 풀어 준다|unhang undo release|지팡이를 위로 홱 잡아챈다||||발목부터 거꾸로 매달린 사람을 풀어 주는 주문은?|[undo release lower float slow soft]친구가 레비코르푸스에 걸려 발목부터 거꾸로 매달려 있습니다.
relashio|Relashio|릴라시오|ruh-LASH-ee-oh|붙잡은 것을 놓게 한다|release|올라갔다 가로지르고 다시 올라가는 모양|0|M6 84C6 56 10 50 26 50L76 50C90 50 94 42 94 14|0|나를 붙잡은 것이 손을 놓게 하는 주문은?|[@fight @bind @dark cut undo release rise light @elem]호수에서 헤엄치는데 무언가가 발목을 꽉 붙잡고 놓지 않습니다.
emancipare|Emancipare|이만시파레||묶인 것을 풀어 준다|release|묶인 곳을 겨눈다||||밧줄이나 사슬에 묶인 사람을 풀어 주는 주문은?|[unlock cut undo release smash vanish fire burn]친구가 밧줄에 꽁꽁 묶여 있습니다. 묶인 것만 풀어 주어야 합니다.
meteolojinx|Meteolojinx Recanto|메테올로징크스 레칸토|mee-tee-OH-loh-jinks reh-KAN-toh|주문으로 만든 날씨를 멈춘다|undo|가운데에서 시작해 오른쪽으로 작은 반원을 그린다 > 되돌아 왼쪽으로 큰 반원을 그린다. 메텔로징크스와 반대다|5|M46 84C50 42 78 44 90 88C86 2 14 2 10 88|1|주문으로 만든 비나 눈을 멈추는 주문은?|[undo proof wind vanish slow fix]사무실 천장에서 비가 쏟아집니다. 누가 주문으로 만든 날씨입니다.
vipera|Vipera Evanesca|비페라 에바네스카|vee-PARE-uh eh-vuh-NES-kuh|불러낸 뱀을 없앤다|snake vanish|뱀처럼 휘어 내려와 고리를 도는 모양|0|M94 12L52 16C38 18 40 32 36 50C34 76 8 80 6 60C8 42 28 42 36 64C44 88 70 84 76 54|0|주문으로 불러낸 뱀을 없애는 주문은?|[snake vanish undo @fight @dark @bind burn fire ice @change shield camp repel]결투 상대가 불러낸 뱀이 이쪽으로 기어 옵니다. 뱀을 없애야 합니다.
reparifarge|Reparifarge|레파리파지|reh-PAR-i-farj|덜 된 변신을 원래대로 되돌린다|undo|왼쪽 위에서 시작한다 > 아래로 둥글게 내려간다 > 오른쪽 위로 올라온다. 글자 U와 같다|22|M10 22C16 94 84 94 90 22|1|덜 된 변신을 원래대로 되돌리는 주문은?|[undo @change]변신술 연습을 하다가 친구의 귀가 토끼 귀로 남았습니다. 원래대로 되돌려야 합니다.`;
// 연습할 수 있는 16개: id|영어 발음|갈래|꼬리표|효과 문제|상황 문제
const BASE = `
protego|pro-TAY-goh|guard|shield camp|방패를 만들어 날아오는 주문을 막는 주문은?|[shield disarm]결투 중에 상대가 이쪽으로 주문을 쏘았습니다. 막아야 합니다.
stupefy|STEW-puh-fye|fight|stun sleep freeze|붉은 빛을 쏘아 상대를 기절시키는 주문은?|
lumos|LOO-mos|light|light|지팡이 끝에 불을 밝히는 주문은?|[light fire spark green patronus write burn]한밤중에 화장실에 가려는데 복도가 깜깜합니다.
expelliarmus|ex-PEL-lee-ar-muss|fight|disarm|상대의 지팡이를 날려 보내는 주문은?|[@fight @bind @dark pull push float move confuse vanish]결투 상대를 다치게 하지 않고 지팡이만 빼앗고 싶습니다.
wingardium|wing-GAR-dee-um leh-vee-OH-sa|move|float move|물건을 공중에 띄우는, 휘두르고 튕기는 동작으로 이름난 주문은?|[float move pull rise]무거운 짐을 들 수가 없습니다. 공중에 띄워서 나르고 싶습니다.
incendio|in-SEN-dee-oh|elem|fire|지팡이에서 불을 피우는 주문은?|[fire burn blast spark green light match write dragon]추운 방에 벽난로가 있는데 성냥이 없습니다.
aguamenti|AH-gwah-MEN-tee|elem|water|지팡이에서 물을 뿜는 주문은?|[water ice storm dig pull]사막을 걷다 물통이 비었습니다. 목이 마릅니다.
arresto|ah-REST-oh mo-MEN-tum|bind|slow freeze|떨어지거나 움직이는 것을 늦추는 주문은?|[slow freeze float soft pull rise bubble wind]친구가 빗자루에서 떨어지고 있습니다. 떨어지는 속도를 늦춰야 합니다.
alohomora|ah-LOH-ho-MOR-ah|find|unlock|잠긴 문과 자물쇠를 여는 주문은?|[unlock smash blast lock cut vanish undo release push]교실 문이 잠겼는데 열쇠가 없습니다. 문을 부수면 안 됩니다.
locomotor|loh-kuh-MOH-tor|move|move|물건을 움직이게 하는 주문은?|
revelio|reh-VEL-ee-oh|find|reveal|숨겨진 것을 드러내는 주문은?|
silencio|si-LEN-see-oh|light|mute hush|소리를 내지 못하게 하는 주문은?|[mute hush sleep freeze]시험공부를 하는데 까마귀가 창가에서 계속 울어 댑니다. 소리만 멈추게 하고 싶습니다.
reparo|reh-PAH-roh|heal|fix undo|부서진 물건을 고치는 주문은?|[fix undo goblet]아끼는 찻잔을 떨어뜨려 세 조각이 났습니다.
riddikulus|ri-di-KULL-lis|guard|boggart|보가트를 우스운 모습으로 바꾸는 주문은?|[@change @prank color sing]옷장에서 내가 가장 무서워하는 모습을 한 보가트가 나왔습니다. 웃음거리로 만들어야 합니다.
finite|fi-NEE-tay in-can-TAH-tem|undo|undo dark|걸려 있는 주문의 효과를 끝내는 주문은?|[undo stun freeze legs]친구가 장난 주문에 걸려 다리가 춤을 멈추지 않습니다. 걸린 주문을 끝내야 합니다.
patronum|ex-PEK-toh pa-TRO-num|guard|patronus|디멘터를 쫓는 수호신을 부르는 주문은?|[@fight @guard light]디멘터가 다가와 행복한 기억을 빼앗아 갑니다. 수호신이 필요합니다.`;
const rows = t => t.trim().split('\n').map(l => l.split('|')), words = t => t ? t.split(' ') : [];
const tale = t => { const m = /^\[(.*?)\](.*)$/.exec(t || ''); return m ? { text: m[2], not: words(m[1]) } : t ? { text: t, not: [] } : null; };
for (const [id, en, cat, tags, ask, sit] of rows(BASE)) Object.assign(byId[id], { en, cat, tags: words(tags), ask, sit: tale(sit) });
export const LORE = []; let cat = '';
for (const [id, name, kr, en, effect, tags, move, src, path, ok, ask, sit] of rows(TEXT)) if (id[0] === '#') cat = id.slice(2); else LORE.push({ id, name, kr, en, cat, effect, tags: words(tags), move: move.split(' > '), src: src === '' ? '해리 포터 위키' : SRC[+src], path, known: ok === '1', ask, sit: tale(sit), lore: true });
export const ALL = [...SPELLS, ...LORE], find = Object.fromEntries(ALL.map(s => [s.id, s]));
