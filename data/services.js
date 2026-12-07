/* ==========================================================================
   모아랩 MOA LAB — 서비스 목록
   --------------------------------------------------------------------------
   새 서비스를 추가할 때는 services 배열의 '준비 중' 항목(id: "next") 앞에
   객체 하나를 복사해 넣고 아래 항목만 바꾸면 됩니다.
     id       : 겹치지 않는 짧은 영문 키
     status   : "live" (운영 중) 또는 "soon" (준비 중)
     category : 카드 위 작은 분류 (예: "운세 · 사주")
     title    : 서비스 이름
     en       : 영문 이름 (없으면 빈 문자열)
     tagline  : 이름 아래 한 줄 소개
     summary  : 카드 본문 설명
     features : 카드 안 특징 목록 (2~4개)
     url      : 서비스 주소 (status가 "live"일 때 필수)
     urlLabel : 주소 표시용 짧은 문자열 (없으면 주소에서 자동 생성)
     accent   : "gold" 또는 "jade" (카드 강조색)
     emblem   : "saju", "book", "plus", "spark" (카드 상단 아이콘)
   번호(01, 02, 03…)는 배열 순서대로 자동으로 붙습니다.
   ========================================================================== */

window.MOA_SERVICES = {
  brand: {
    name: "모아랩",
    en: "MOA LAB",
    tagline: "직접 만든 서비스를 한곳에."
  },
  services: [
    {
      id: "saju",
      status: "live",
      category: "운세 · 사주",
      title: "운세연구소",
      en: "UNSE LAB",
      tagline: "사주 · 궁합 · 타로 · MBTI · 오늘의 모임",
      summary: "이름과 생년월일로 사주팔자를 풀고, 2027 신년운세와 궁합, 타로, 40문항 MBTI까지. 2~8명이 모인 자리의 케미도 미리 볼 수 있습니다.",
      features: [
        "1900~2050 정밀 사주팔자",
        "2027 신년운세 · 궁합 · 타로",
        "40문항 MBTI · 오늘의 모임",
        "부적 3종 · 결과 카드 저장/공유"
      ],
      url: "https://unse-lab.github.io/saju/",
      urlLabel: "unse-lab.github.io/saju",
      accent: "gold",
      emblem: "saju"
    },
    {
      id: "library",
      status: "live",
      category: "도서관 · 문학",
      title: "열린서재",
      en: "OPEN SHELF",
      tagline: "무료 온라인 도서관",
      summary: "저작권이 끝난 한국 고전은 원문 그대로, 지금 읽고 싶은 책은 핵심 요약으로. 전국 공공 전자도서관의 무료 대출까지 이어집니다.",
      features: [
        "고전 원문 17편 무료 열람",
        "명작 요약 98권",
        "전국 공공 전자도서관 무료 대출 찾기",
        "전자책 리더 · 내 서재"
      ],
      url: "https://open-seojae.github.io/",
      urlLabel: "open-seojae.github.io",
      accent: "jade",
      emblem: "book"
    },
    {
      id: "color",
      status: "live",
      category: "스타일 · 퍼스널컬러",
      title: "컬러랩",
      en: "COLOR LAB",
      tagline: "퍼스널컬러 진단 & 옷 색 매칭",
      summary: "얼굴 사진 한 장이나 8문항 질문으로 12가지 퍼스널컬러 톤을 찾고, 가상 드레이프와 옷 색 매칭, 결과 카드 저장까지. 사진은 기기 안에서만 분석합니다.",
      features: [
        "사진·카메라로 12톤 진단",
        "가상 드레이프 12색 비교",
        "옷 색 매칭 · 데일리 코디",
        "결과 카드 저장·공유"
      ],
      url: "https://total-portal.github.io/color/",
      urlLabel: "total-portal.github.io/color",
      accent: "jade",
      emblem: "spark"
    }
  ]
};
