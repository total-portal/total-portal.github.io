#!/usr/bin/env python3
"""콘텐츠랩 — 오늘의 트렌드 수집 (GitHub Actions에서 매일 실행)

만드는 파일
  studio/trends.json                 사이트가 읽는 데이터
  studio/src/trends-fallback.js      로컬(file://) 미리보기용 내장 데이터

수집처
  · Google 뉴스 한국 주요 뉴스 RSS  → 실시간 인기 키워드
  · 네이버 금융 시가총액 상위      → 인기 종목(코스피·코스닥)

표준 라이브러리만 사용합니다. (requests 불필요)
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from xml.etree import ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
KST = timezone(timedelta(hours=9))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36"

NEWS_FEEDS = [
    ("Google 뉴스", "https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko"),
    ("Google 뉴스 경제", "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko"),
]
STOCK_URL = "https://m.stock.naver.com/api/stocks/marketValue/{market}?page=1&pageSize=8"


def get(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def clean_title(title):
    t = re.sub(r"\s*-\s*[^-]{0,20}$", "", title)          # 언론사 제거
    t = re.sub(r"^\[[^\]]{1,12}\]\s*", "", t)              # [단독] 등
    t = t.replace("&quot;", '"').replace("&amp;", "&")
    t = re.sub(r"[\"'“”‘’]", "", t)
    t = re.split(r"[,·:\[\]()]", t)[0].strip()
    t = re.sub(r"\s+", " ", t)
    return t


def useful(word):
    if not (2 <= len(word) <= 22):
        return False
    if re.search(r"(습니다|합니다|했다|한다|입니다|인데|는데|까요|나요)$", word):
        return False
    if len(word.split()) > 5:
        return False
    return True


STOPWORDS = set("""대통령 정부 국회 오늘 관련 발표 기자 사진 영상 종합 단독 속보 가능 예정 논란 확인
우리 이번 지난 대한 위한 통해 대해 있다 없다 한다 했다 된다 됐다 이다 그리고 하지만 그러나 이날 당시 현재
모두 첫 등 및 것 수 때 중 더 또 안 못 잘 가장 매우 국민 사회 경제 정치 세계 오전 오후
그런데 그래서 이렇게 그렇게 어떻게 무엇 누구 어디 언제 왜 좀 함께 다시 아직 이미 벌써
최대 최소 계속 만에 내년 올해 전년 전년비 지난달 이달 하루 시간 경우 내용 사실 문제 상황 관계 입장
결과 영향 수준 규모 전망 예상 분석 대응 강화 확대 축소 증가 감소 상승 하락 기록 결정 마련 추진 진행
운영 지원 마감 시작 종료 공개 공동 주요 핵심 첫날 마지막 정리 점검 필요 가능성 우려 기대 관심 주목
오전 오후 오늘도 이날도 하면서 이라고 라고 라는 다는 한다는 했다는 된다는
상보 올리고 개월 년째 만원 억원 조원 개국 분기 매년 지난해 올해도 내년도""".split()
)
STOPWORDS = set(x for x in STOPWORDS if x)
PARTICLES = ("이", "가", "은", "는", "을", "를", "의", "에", "에서", "으로", "로", "와", "과", "도", "만", "께", "보다")

def collect_headlines(limit=90):
    titles = []
    for source, url in NEWS_FEEDS:
        try:
            root = ET.fromstring(get(url))
        except Exception as e:
            print("feed 실패", source, e, file=sys.stderr)
            continue
        for item in root.iter("item"):
            raw = (item.findtext("title") or "").strip()
            t = re.sub(r"\s*-\s*[^-]{0,20}$", "", raw)
            t = t.replace("&quot;", '"').replace("&amp;", "&")
            if t:
                titles.append(t)
    return titles[:limit]


def collect_keywords():
    titles = collect_headlines()
    if not titles:
        return []
    blob = " ".join(titles)
    freq, first_seen = {}, {}
    for idx, title in enumerate(titles):
        seen = set()
        for tok in re.findall(r"[가-힣]{2,9}", title):
            if tok in STOPWORDS or tok in seen:
                continue
            if tok.endswith(("다", "요", "고", "며", "면", "서", "나", "지", "게", "데", "에도", "에서", "으로", "라고", "라는")):
                continue
            seen.add(tok)
            freq[tok] = freq.get(tok, 0) + 1
            first_seen.setdefault(tok, idx)
    scored = []
    for tok, n in freq.items():
        if n < 2:
            continue
        p = sum(len(re.findall(tok + part, blob)) for part in PARTICLES)
        score = n * 3 + p
        scored.append((score, n, first_seen[tok], tok))
    scored.sort(key=lambda x: (-x[0], -x[1], x[2]))
    words = []
    for score, n, _, tok in scored:
        if any(tok in w or w in tok for w in words):
            continue
        words.append(tok)
        if len(words) >= 12:
            break
    if len(words) < 6:
        for title in titles:
            w = clean_title(title)
            if useful(w) and all(w not in x and x not in w for x in words):
                words.append(w)
            if len(words) >= 12:
                break
    return [{"rank": i + 1, "word": w, "source": "Google 뉴스"} for i, w in enumerate(words[:12])]


def collect_stocks():
    rows = []
    for market in ("KOSPI", "KOSDAQ"):
        try:
            data = json.loads(get(STOCK_URL.format(market=market)))
        except Exception as e:
            print("stock 실패", market, e, file=sys.stderr)
            continue
        for s in data.get("stocks", [])[:8]:
            rows.append({
                "name": s.get("stockName", ""),
                "code": s.get("itemCode", ""),
                "price": s.get("closePrice", ""),
                "change": s.get("fluctuationsRatio", ""),
                "dir": (s.get("compareToPreviousPrice") or {}).get("text", ""),
                "market": market,
            })
    rows.sort(key=lambda r: (r["market"] != "KOSPI",))
    return [{"rank": i + 1, **r} for i, r in enumerate(rows[:12])]


def load_old():
    try:
        with open(os.path.join(HERE, "trends.json"), encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def main():
    now = datetime.now(KST)
    old = load_old()
    new_keywords = collect_keywords()
    new_stocks = collect_stocks()
    # 수집이 막힌 날(네트워크·차단)에는 어제 데이터를 그대로 둡니다.
    if not new_keywords:
        new_keywords = old.get("keywords", [])
    if not new_stocks:
        new_stocks = old.get("stocks", [])
    payload = {
        "updated_at": now.isoformat(timespec="seconds"),
        "date": now.strftime("%Y-%m-%d"),
        "source": ["Google 뉴스 RSS", "네이버 금융"],
        "keywords": new_keywords,
        "stocks": new_stocks,
        "note": "키워드는 주요 뉴스 제목에서, 종목은 시가총액 상위에서 자동 수집합니다.",
    }
    out = os.path.join(HERE, "trends.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
    print("wrote", out, "keywords", len(payload["keywords"]), "stocks", len(payload["stocks"]))

    fb = os.path.join(HERE, "src", "trends-fallback.js")
    if os.path.isdir(os.path.dirname(fb)):
        with open(fb, "w", encoding="utf-8") as f:
            f.write("window.CL_TRENDS_FALLBACK = ")
            json.dump(payload, f, ensure_ascii=False, indent=1)
            f.write(";\n")
        print("wrote", fb)


if __name__ == "__main__":
    main()
