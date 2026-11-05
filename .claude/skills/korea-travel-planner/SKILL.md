---
name: korea-travel-planner
description: 한국 거주자를 위한 여행 계획 스킬. 국내여행(제주, 부산, 강릉 등)과 한국 출발 해외여행 모두 지원한다. 여행 일정 짜기, 원화(KRW) 예산 나누기, 짐 목록, 출발 전 준비 일정, 전자여행허가·면세한도 등 출국 준비, 코레일·SRT·네이버지도·카카오맵·야놀자 같은 한국 서비스 기준의 교통·숙소·식당 안내가 필요할 때 사용한다. 사용자가 여행, 여행 계획, 일정, 여행 예산, 짐 싸기, 휴가, 연휴 여행을 언급하면 사용한다.
---

# 한국용 여행 플래너

ailabs-393의 travel-planner 스킬(MIT)을 한국 사용자에 맞게 고친 버전이다.
모든 답변은 **한국어**로, 금액은 **원화(KRW)** 기준으로 쓴다. 해외여행이면 현지 통화를 함께 적는다.

## 1단계: 여행 종류 판단

먼저 **국내여행**인지 **해외여행**인지 정한다. 이 구분에 따라 필요한 내용이 크게 달라진다.

| 항목 | 국내여행 | 해외여행 |
|---|---|---|
| 참고 문서 | `references/korea_domestic.md` | `references/overseas_from_korea.md` |
| 비자·전자여행허가 | 생략 | 필수 확인 |
| 환전·로밍·플러그 | 생략 | 필수 확인 |
| 지도 앱 | 네이버지도·카카오맵 (구글맵 X) | 구글맵 |
| 항공권 예산 | 제주·섬 여행만 | 별도 항목으로 크게 잡음 |
| 문화 예절 | 생략 (지역 축제·특산물 위주) | 현지 예절 안내 |

## 2단계: 저장된 취향 확인

```bash
python3 [SKILL_DIR]/scripts/travel_db.py is_initialized
```

- `true`: `get_preferences`로 취향을 불러와 바로 3단계로 간다.
- `false`: 아래 항목을 **한 번에 짧게** 물어본다. 사용자가 귀찮아하면 기본값(보통 예산, 보통 일정, 맛집·관광 위주)으로 진행한다.
  - 예산 수준: 알뜰 / 보통 / 여유
  - 일정 강도: 여유롭게 / 보통 / 빡빡하게
  - 숙소 취향: 호텔, 펜션, 게스트하우스, 리조트, 한옥스테이, 캠핑 등
  - 동행: 혼자, 커플, 가족(아이·부모님 동반 여부), 친구
  - 관심사: 맛집, 카페, 자연·등산, 바다, 역사·문화, 쇼핑, 사진, 온천·스파, 액티비티
  - 이동수단: 자차, 렌터카, 대중교통(KTX·버스)
  - 못 먹는 음식·알레르기, 이동 불편 여부
  - 다녀온 곳, 가보고 싶은 곳

저장:

```python
import sys
sys.path.append('[SKILL_DIR]/scripts')
from travel_db import save_preferences

save_preferences({
    "budget_level": "보통",          # 알뜰 / 보통 / 여유
    "pace_preference": "보통",       # 여유롭게 / 보통 / 빡빡하게
    "accommodation_preference": ["호텔", "한옥스테이"],
    "travel_companions": "커플",
    "interests": ["맛집", "카페", "바다"],
    "transport_preference": "렌터카",
    "dietary_restrictions": [],
    "previous_destinations": ["제주", "부산", "도쿄"],
    "bucket_list": [{"destination": "삿포로", "notes": "겨울 눈축제"}]
})
```

`[SKILL_DIR]`은 이 스킬 폴더의 실제 경로로 바꾼다.

## 3단계: 여행 정보 받기

꼭 필요한 것만 묻는다: **어디로, 언제(며칠), 누구와, 예산, 꼭 하고 싶은 것**.
날짜가 명절·연휴·성수기(7월 말~8월 초, 12월 말)인지 확인하고, 그렇다면 예매 경쟁과 가격 상승을 미리 알린다.

```python
from travel_db import add_trip

trip_id = add_trip({
    "trip_type": "domestic",          # domestic(국내) / overseas(해외)
    "destination": {"city": "강릉", "country": "대한민국", "region": "강원"},
    "departure_date": "2026-12-24",
    "return_date": "2026-12-26",
    "duration_days": 3,
    "budget": {"total": 600000, "currency": "KRW"},
    "travelers": 2,
    "transport": "KTX",
    "climate": "겨울",
    "activities": ["바다", "카페", "맛집"]
}, status="current")
```

## 4단계: 최신 정보 검색

가격, 운영시간, 휴무일, 입국 규정은 자주 바뀐다. **반드시 웹 검색으로 확인**하고, 확인 못 한 내용은 "확인 필요"라고 표시한다.

검색어 예시 (한국어로 검색하면 국내 블로그·공식 정보가 잘 나온다):
- 국내: "[지역] 2박3일 코스", "[지역] 맛집 웨이팅", "[관광지] 휴무일 운영시간", "[지역] 축제 [월]", "[지역] 렌터카 vs 대중교통"
- 해외: "[국가] 한국인 무비자 입국 조건 [연도]", "[국가] 전자여행허가", "외교부 해외안전여행 [국가]", "[도시] 교통패스", "[도시] [월] 날씨 옷차림"

## 5단계: 여행 계획 작성

다음 순서로 작성한다. 뼈대는 `scripts/plan_generator.py`로 만들고 내용은 검색 결과로 채운다.

```bash
python3 [SKILL_DIR]/scripts/plan_generator.py --trip-id <id>
```

**A. 날짜별 일정**
- 동선이 가까운 곳끼리 묶는다. 이동 시간을 꼭 적는다 (예: "강릉역 → 안목해변, 버스 25분 / 택시 15분").
- 식사는 구체적 식당 후보 + 웨이팅 여부, 브레이크타임, 휴무일을 적는다.
- 국내 관광지는 **월요일 휴무**가 많으니 요일을 확인한다.
- 일정 강도: 여유롭게 = 하루 2곳, 보통 = 3곳, 빡빡하게 = 4곳 이상.

```
1일차 (12/24 수) 서울 → 강릉
- 08:00 서울역 KTX 출발 → 09:50 강릉역 도착 (코레일톡 예매, 약 2만7천원/인, 확인 필요)
- 10:30 안목해변 커피거리 (버스 또는 택시 15분)
- 12:30 점심: 초당순두부마을 (웨이팅 30분 예상)
- ...
예상 비용: 1인 약 8만원 (교통·식사·입장료)
```

**B. 예산표 (원화)**
- 국내: 숙박 / 교통 / 식비 / 관광·체험 / 기타
- 해외: **항공권** / 숙박 / 현지교통 / 식비 / 관광·체험 / 쇼핑·기타 / 여행자보험·통신
- 1인 기준과 전체 금액을 함께 적고, 예비비 10~15%를 권한다.

**C. 짐 목록** — 국내/해외, 계절, 활동에 맞게 체크박스로 작성.

**D. 출발 전 준비 일정** — 예매 오픈일(KTX는 2026년 10월부터 출발 2개월 전, 명절은 별도 예매), 전자여행허가 신청, 환전·로밍 등을 날짜와 함께 적는다.

**E. 현지 정보**
- 국내: 지역 특산물·축제, 주차 정보, 우천 시 대체 코스
- 해외: 입국 조건, 현지 예절·팁 문화, 치안·흔한 사기, 긴급연락처(영사콜센터 +82-2-3210-0404)

## 6단계: 여행 중 지출 기록

```python
from travel_db import add_expense, get_budget_summary

add_expense(trip_id, {"category": "식비", "amount": 32000, "description": "초당순두부"})
get_budget_summary(trip_id)  # 총예산, 사용액, 남은 금액, 항목별 합계
```

해외 지출은 원화로 환산해 `amount`에 넣고, 현지 금액은 `local_amount`, `local_currency`에 따로 적는다.

## 7단계: 여행 후 정리

```python
from travel_db import move_trip_to_past, add_previous_destination
move_trip_to_past(trip_id)
add_previous_destination("강릉")
```

## 원칙

1. **최신 정보는 검색으로 확인한다.** 가격·규정을 기억에만 의존해 단정하지 않는다.
2. **국내는 한국 서비스 기준으로 안내한다.** 국내 길찾기에 구글맵을 추천하지 않는다.
3. **무리한 일정을 짜지 않는다.** 이동·웨이팅 시간을 넉넉히 잡는다.
4. **예약이 필요한 것을 먼저 알린다.** 명절 KTX, 인기 숙소, 캠핑장·휴양림, 국립공원 대피소, 인기 식당.
5. **결과는 바로 쓸 수 있게 쓴다.** 표와 체크리스트를 쓰고, 앱 이름과 예약 시점을 구체적으로 적는다.

## 데이터 저장 위치

- 기본: `~/.claude/korea_travel_planner/` (`preferences.json`, `trips.json`)
- 다른 곳에 저장하려면 환경변수 `KOREA_TRAVEL_DATA_DIR`을 지정한다.
- 클라우드 세션처럼 종료 후 지워지는 환경이면, 사용자에게 이 사실을 알리고 필요하면 `export` 결과를 저장소에 보관하도록 제안한다.

```bash
python3 scripts/travel_db.py stats        # 여행 통계
python3 scripts/travel_db.py get_trips current
python3 scripts/travel_db.py export > backup.json
```

## 참고 문서

- `references/korea_domestic.md`: 국내여행 앱·예약·지역별 팁
- `references/overseas_from_korea.md`: 한국 출발 해외여행 준비 (전자여행허가, 면세한도, 환전·통신, 공항)
