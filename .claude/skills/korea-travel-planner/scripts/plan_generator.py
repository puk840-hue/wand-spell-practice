#!/usr/bin/env python3
"""
한국용 여행 계획 생성기

일정 뼈대, 원화 예산표, 짐 목록, 출발 전 준비 일정을 만든다.
실제 장소·가격은 웹 검색 결과로 채워야 한다.
원본: ailabs-393/ai-labs-claude-skills travel-planner (MIT)
"""

import sys
import json
from pathlib import Path
from datetime import datetime, timedelta, date
from typing import Dict, Any, List

sys.path.insert(0, str(Path(__file__).parent))
from travel_db import get_preferences, get_trip_by_id  # noqa: E402

WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"]

PACE_MAP = {"여유롭게": 2, "relaxed": 2, "보통": 3, "moderate": 3, "빡빡하게": 4, "packed": 4}
LEVEL_MAP = {"budget": "알뜰", "mid-range": "보통", "luxury": "여유"}


def _parse_date(value: str):
    try:
        return datetime.fromisoformat(value).date()
    except (TypeError, ValueError):
        return None


def generate_daily_itinerary(num_days: int, start_date: str = "", pace: str = "보통",
                             trip_type: str = "domestic") -> List[Dict[str, Any]]:
    """날짜별 일정 뼈대. 장소는 검색 후 채운다."""
    start = _parse_date(start_date)
    count = PACE_MAP.get(pace, 3)
    slots = [("오전", "10:00-12:00"), ("점심", "12:00-13:30"), ("오후", "14:00-17:00"),
             ("저녁", "18:00-20:00"), ("밤", "20:00-22:00")]
    activity_slots = [s for s in slots if s[0] != "점심"][:count]

    itinerary = []
    for day in range(1, num_days + 1):
        d = start + timedelta(days=day - 1) if start else None
        plan = {
            "day": f"{day}일차",
            "date": f"{d.isoformat()} ({WEEKDAYS[d.weekday()]})" if d else "",
            "schedule": [{"time": t, "slot": n, "place": "(검색 후 채우기)", "move": "이동수단·시간"}
                         for n, t in activity_slots],
            "meals": {"점심": "식당 후보 (웨이팅·브레이크타임·휴무일 확인)",
                      "저녁": "식당 후보"},
            "stay": "숙소",
            "notes": [],
        }
        if d and d.weekday() == 0:
            plan["notes"].append("월요일: 박물관·미술관 등 휴무 여부 확인")
        if day == 1:
            plan["notes"].append("첫날: 이동·체크인 시간을 고려해 가볍게" +
                                 (" (비행시간·시차 고려)" if trip_type == "overseas" else ""))
        if day == num_days and num_days > 1:
            plan["notes"].append("마지막 날: 체크아웃 후 짐 보관, 귀가 교통편 시간 확인")
        itinerary.append(plan)
    return itinerary


def calculate_budget_breakdown(total_budget: float, num_days: int, level: str = "보통",
                               trip_type: str = "domestic", travelers: int = 1) -> Dict[str, Any]:
    """원화 예산표. 해외여행은 항공권을 별도 항목으로 잡는다."""
    level = LEVEL_MAP.get(level, level)
    if trip_type == "overseas":
        table = {
            "알뜰": {"항공권": 0.35, "숙박": 0.25, "식비": 0.15, "현지교통": 0.07, "관광·체험": 0.08, "쇼핑·기타": 0.05, "보험·통신": 0.05},
            "보통": {"항공권": 0.30, "숙박": 0.28, "식비": 0.15, "현지교통": 0.06, "관광·체험": 0.10, "쇼핑·기타": 0.07, "보험·통신": 0.04},
            "여유": {"항공권": 0.30, "숙박": 0.33, "식비": 0.15, "현지교통": 0.05, "관광·체험": 0.09, "쇼핑·기타": 0.05, "보험·통신": 0.03},
        }
    else:
        table = {
            "알뜰": {"숙박": 0.35, "교통": 0.25, "식비": 0.25, "관광·체험": 0.10, "기타": 0.05},
            "보통": {"숙박": 0.38, "교통": 0.20, "식비": 0.25, "관광·체험": 0.12, "기타": 0.05},
            "여유": {"숙박": 0.45, "교통": 0.15, "식비": 0.25, "관광·체험": 0.10, "기타": 0.05},
        }
    alloc = table.get(level, table["보통"])
    days = max(num_days, 1)
    people = max(travelers, 1)
    breakdown = {
        k: {"합계": int(round(total_budget * v, -3)), "1인": int(round(total_budget * v / people, -3)),
            "비율": f"{int(v * 100)}%"}
        for k, v in alloc.items()
    }
    return {
        "통화": "KRW",
        "총예산": total_budget,
        "인원": people,
        "1인_예산": int(round(total_budget / people, -3)),
        "하루_평균": int(round(total_budget / days, -3)),
        "항목별": breakdown,
        "권장_예비비": int(round(total_budget * 0.1, -3)),
        "메모": "비율은 출발점일 뿐이다. 실제 항공권·숙소 가격을 검색해 조정한다.",
    }


def generate_packing_checklist(trip_type: str, climate: str, activities: List[str],
                               companions: str = "") -> Dict[str, List[str]]:
    """국내/해외, 계절, 활동별 짐 목록."""
    c = (climate or "").lower()
    checklist: Dict[str, List[str]] = {
        "필수": ["신분증", "휴대폰·충전기", "보조배터리", "카드·약간의 현금", "상비약(소화제·진통제·밴드)", "개인 복용약"],
        "세면·위생": ["칫솔·치약", "스킨케어", "선크림", "물티슈"],
        "옷": [],
        "활동": [],
    }
    if trip_type == "overseas":
        checklist["필수"] = ["여권 (유효기간 6개월 이상)", "전자여행허가·비자 확인서", "항공권·숙소 예약 확인 (오프라인 저장)",
                           "트래블카드·해외결제 카드", "현지 통화 현금", "eSIM·유심·로밍", "멀티 어댑터(돼지코)",
                           "여행자보험 증서", "여권 사본·사진", "휴대폰·충전기", "보조배터리 (기내 반입만 가능)", "상비약·개인 복용약"]
        checklist["세면·위생"].append("액체류는 100ml 이하 용기에 (기내용)")

    if any(k in c for k in ["여름", "summer", "더", "warm", "tropical", "동남아"]):
        checklist["옷"] += ["반팔·반바지", "얇은 겉옷 (실내 냉방)", "모자·선글라스", "샌들", "우산 (장마·스콜)"]
    elif any(k in c for k in ["겨울", "winter", "cold", "추"]):
        checklist["옷"] += ["패딩", "내복·히트텍", "목도리·장갑·비니", "두꺼운 양말", "핫팩", "미끄럼 덜한 신발"]
    else:
        checklist["옷"] += ["얇은 옷 여러 겹", "가디건·바람막이", "긴바지", "편한 운동화", "접이식 우산"]

    items = {
        "바다": ["수영복", "래시가드", "비치타월", "방수팩", "아쿠아슈즈"],
        "등산": ["등산화", "배낭", "물·간식", "등산스틱", "바람막이"],
        "캠핑": ["침낭", "랜턴", "모기기피제", "여분 옷"],
        "온천": ["갈아입을 속옷", "작은 수건"],
        "사진": ["카메라", "여분 배터리·메모리카드", "삼각대"],
        "스키": ["방한장갑", "고글", "넥워머"],
        "출장": ["정장·셔츠", "노트북", "명함"],
    }
    for act in activities:
        for key, vals in items.items():
            if key in act:
                checklist["활동"] += vals
    if any(k in (companions or "") for k in ["아이", "가족", "family"]):
        checklist["활동"] += ["아이 간식·물", "아이 상비약", "여벌 옷", "휴대용 놀잇감"]

    for k in checklist:
        checklist[k] = list(dict.fromkeys(checklist[k]))  # 순서 유지하며 중복 제거
    return checklist


def generate_pre_trip_checklist(trip_type: str, departure_date: str) -> List[Dict[str, Any]]:
    """출발일 기준 준비 일정."""
    dep = _parse_date(departure_date) or (date.today() + timedelta(days=30))
    days_left = (dep - date.today()).days

    def when(days_before: int) -> str:
        return (dep - timedelta(days=days_before)).isoformat()

    if trip_type == "overseas":
        stages = [
            (60, "2개월 전", ["여권 유효기간 확인 (6개월 미만이면 재발급)", "항공권 예약 (가격 알림 설정)", "숙소 예약",
                            "비자·전자여행허가 필요 여부 확인", "외교부 해외안전여행에서 여행경보 확인"]),
            (30, "1개월 전", ["전자여행허가 신청 (공식 사이트)", "여행자보험 가입", "인기 투어·입장권 예약",
                            "교통패스 비교", "트래블카드 발급"]),
            (14, "2주 전", ["환전 (앱 환전 후 수령 등)", "eSIM·유심·로밍 준비", "해외결제 카드의 원화결제(DCC) 차단",
                          "인천공항 터미널(T1/T2) 확인", "스마트패스 등록"]),
            (7, "1주 전", ["짐 싸기 (보조배터리는 기내로)", "예약 내역 오프라인 저장", "현지 날씨 확인", "입국 사전등록(해당 국가)"]),
            (1, "전날", ["온라인 체크인", "공항 가는 교통편·시간 확인", "여권·지갑·휴대폰 최종 확인"]),
        ]
    else:
        stages = [
            (60, "2개월 전", ["KTX·SRT 예매 (출발 2개월 전 오픈, 명절은 별도 예매)"]),
            (30, "1개월 전", ["숙소 예약 (성수기·주말은 더 일찍)",
                            "휴양림·캠핑장·국립공원 대피소 예약 오픈일 확인", "렌터카 예약 (제주·섬)"]),
            (14, "2주 전", ["인기 식당 예약 (캐치테이블·네이버 예약)", "체험·입장권 예약", "지역 축제 일정 확인"]),
            (3, "3일 전", ["날씨 확인 (태풍·장마·대설)", "관광지·식당 휴무일 재확인", "짐 싸기"]),
            (1, "전날", ["교통편 시간 재확인", "충전", "주차·이동 동선 확인"]),
        ]

    result = []
    for days_before, label, tasks in stages:
        entry = {"시점": label, "날짜": when(days_before), "할 일": tasks}
        if days_left < days_before:
            entry["시점"] += " (이미 지남: 최대한 빨리 처리)"
        result.append(entry)
    return result


def generate_trip_plan(trip: Dict[str, Any]) -> Dict[str, Any]:
    prefs = get_preferences()
    trip_type = trip.get("trip_type", "domestic")
    duration = trip.get("duration_days", 3)
    return {
        "trip_id": trip.get("id", ""),
        "여행종류": "국내" if trip_type == "domestic" else "해외",
        "목적지": trip.get("destination", {}),
        "기간": {"출발": trip.get("departure_date", ""), "귀가": trip.get("return_date", ""), "일수": duration},
        "일정": generate_daily_itinerary(duration, trip.get("departure_date", ""),
                                       prefs.get("pace_preference", "보통"), trip_type),
        "예산": calculate_budget_breakdown(trip.get("budget", {}).get("total", 0), duration,
                                         prefs.get("budget_level", "보통"), trip_type, trip.get("travelers", 1)),
        "짐목록": generate_packing_checklist(trip_type, trip.get("climate", ""), trip.get("activities", []),
                                          prefs.get("travel_companions", "")),
        "준비일정": generate_pre_trip_checklist(trip_type, trip.get("departure_date", "")),
        "참고문서": "references/korea_domestic.md" if trip_type == "domestic" else "references/overseas_from_korea.md",
        "생성시각": datetime.now().isoformat(timespec="seconds"),
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="여행 계획 뼈대 생성")
    parser.add_argument("--trip-id", required=True, help="travel_db에 저장된 여행 ID")
    parser.add_argument("--output", help="결과를 저장할 JSON 파일 경로")
    args = parser.parse_args()

    trip = get_trip_by_id(args.trip_id)
    if not trip:
        print(f"여행을 찾을 수 없습니다: {args.trip_id}")
        sys.exit(1)

    plan = generate_trip_plan(trip)
    text = json.dumps(plan, indent=2, ensure_ascii=False)
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
        print(f"여행 계획 생성 완료: {args.output}")
    else:
        print(text)
