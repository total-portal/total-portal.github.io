/* ==========================================================================
   컬러랩 COLOR LAB — 퍼스널컬러 진단 (전부 브라우저 안에서 계산)
   · 사진은 어디에도 전송/저장하지 않습니다. Canvas로 읽고 메모리에서 끝납니다.
   · 외부 요청은 관리자 방문자 카운터(assets/counter.js)뿐입니다.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ utils */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function clamp(n, a, b) { return n < a ? a : (n > b ? b : n); }
  function round(n, d) { var p = Math.pow(10, d || 0); return Math.round(n * p) / p; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function toHex(r, g, b) {
    return "#" + [r, g, b].map(function (v) {
      var s = clamp(Math.round(v), 0, 255).toString(16);
      return s.length === 1 ? "0" + s : s;
    }).join("").toUpperCase();
  }
  function hexToRgb(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function relLum(hex) {
    var c = hexToRgb(hex), a = [c.r, c.g, c.b].map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function readableInk(hex) { return relLum(hex) > 0.42 ? "#191b1d" : "#fdfaf2"; }
  function todayKST() {
    var d = new Date(Date.now() + 9 * 36e5);
    return d.getUTCFullYear() + "." + pad2(d.getUTCMonth() + 1) + "." + pad2(d.getUTCDate());
  }

  /* sRGB → CIE Lab (D65) */
  function rgbToLab(r, g, b) {
    var f = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var R = f(r), G = f(g), B = f(b);
    var X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
    var Y = (R * 0.2126729 + G * 0.7151522 + B * 0.0721750) / 1.0;
    var Z = (R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883;
    var g_ = function (t) { return t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116); };
    var fx = g_(X), fy = g_(Y), fz = g_(Z);
    var L = 116 * fy - 16, A = 500 * (fx - fy), BB = 200 * (fy - fz);
    var C = Math.sqrt(A * A + BB * BB);
    var H = (Math.atan2(BB, A) * 180 / Math.PI + 360) % 360;
    return { L: L, a: A, b: BB, C: C, H: H };
  }

  /* --------------------------------------------------------------- tone data */
  /* 12 tones. t/v/c = 포지션 맵 앵커 (t 웜 +, v 밝음 +, c 선명 +) */
  var TONES = {
    spring_light: {
      name: "봄 라이트", en: "SPRING LIGHT", family: "spring", season: "봄 웜", t: 0.62, v: 0.82, c: 0.5,
      tagline: "맑고 부드러운 봄 햇살 같은 톤. 연한 파스텔과 크림색이 얼굴을 화사하게 밝혀 줍니다.",
      cardLine: "연한 크림과 살구빛이 나를 가장 환하게 만드는 사람.",
      traits: [
        "피부에 노란빛이 은은하고, 볼은 복숭아빛으로 쉽게 상기됩니다.",
        "밝은 갈색 머리와 부드러운 눈매가 잘 어울립니다.",
        "파스텔·크림처럼 <b>밝고 부드러운 색</b>에서 얼굴이 맑아 보입니다.",
        "검정·버건디처럼 무거운 색은 얼굴을 가라앉힐 수 있어요."
      ],
      best: [
        { hex: "#F6C6B4", n: "살구" }, { hex: "#FFD9C0", n: "피치" }, { hex: "#FFE08A", n: "버터" },
        { hex: "#BEE3B0", n: "새싹" }, { hex: "#9FD8CE", n: "민트" }, { hex: "#BFD9F2", n: "하늘" },
        { hex: "#E8C7E0", n: "라일락" }, { hex: "#F5E9D7", n: "크림" }
      ],
      worst: [
        { hex: "#4A4A55", n: "차콜" }, { hex: "#6B2D3C", n: "버건디" },
        { hex: "#2E4A3A", n: "딥그린" }, { hex: "#7A6A8A", n: "애쉬퍼플" }
      ],
      style: {
        clothes: { text: "아이보리·크림 니트, 연한 코랄 셔츠, 밝은 데님. 검정보다 밝은 톤의 레이어드가 잘 맞습니다.", chips: ["#F5E9D7", "#F6C6B4", "#BFD9F2"] },
        hair: { text: "밝은 갈색·꿀빛 브라운, 가벼운 애쉬 브라운. 새까만 염색은 한 톤 밝게 하는 편이 좋아요.", chips: ["#B9895A", "#D3A97E", "#8C6A4A"] },
        acc: { text: "옐로 골드·로즈골드 소품, 작고 가벼운 디자인. 펄과 오팔이 잘 어울립니다.", chips: ["#E3C48A", "#E8B4A6", "#F3E7D2"] },
        makeup: { text: "피치·코랄 블러셔, 글로시한 코랄 립, 브라운 마스카라. 회보라 섀도는 가볍게만.", chips: ["#EF9C82", "#E8735B", "#D9A97F"] }
      },
      drapeWorst: "#2B3A78"
    },
    spring_bright: {
      name: "봄 브라이트", en: "SPRING BRIGHT", family: "spring", season: "봄 웜", t: 0.76, v: 0.66, c: 0.78,
      tagline: "선명한 생기의 톤. 원색에 가까운 맑은 색을 올릴수록 얼굴이 또렷하게 살아납니다.",
      cardLine: "맑은 코랄과 터콰이즈가 나를 또렷하게 살리는 사람.",
      traits: [
        "얼굴의 대비가 살아 있어 맑고 선명한 색이 잘 받습니다.",
        "노란기 도는 밝은 피부, 윤기 있는 머리카락을 가진 경우가 많아요.",
        "비비드한 코랄·터콰이즈·라임이 얼굴을 밝혀 줍니다.",
        "탁한 회색빛·애쉬 계열은 생기를 가라앉힙니다."
      ],
      best: [
        { hex: "#FF7F50", n: "코랄" }, { hex: "#FFC61A", n: "골든옐로" }, { hex: "#7BD389", n: "라임" },
        { hex: "#22C1C3", n: "터콰이즈" }, { hex: "#5AA9E6", n: "클리어블루" }, { hex: "#FF9EBB", n: "핫핑크" },
        { hex: "#FF6F3C", n: "오렌지" }, { hex: "#FFF4E0", n: "아이보리" }
      ],
      worst: [
        { hex: "#5B5B66", n: "슬레이트" }, { hex: "#3B2F4A", n: "딥플럼" },
        { hex: "#6E6252", n: "애쉬브라운" }, { hex: "#26433B", n: "포레스트" }
      ],
      style: {
        clothes: { text: "선명한 단색 아이템, 크리스프한 셔츠. 톤온톤보다 또렷한 컬러 포인트가 좋습니다.", chips: ["#FF7F50", "#22C1C3", "#FFC61A"] },
        hair: { text: "윤기 있는 밝은 갈색, 구리빛 브라운. 무광 애쉬나 흑발은 생기를 줄일 수 있어요.", chips: ["#B5713F", "#A85A32", "#D19A62"] },
        acc: { text: "광택 있는 골드, 컬러 스톤. 작아도 반짝이는 소품이 잘 맞습니다.", chips: ["#DDB24C", "#E76F51", "#62C4C0"] },
        makeup: { text: "코랄·오렌지 립, 살구 블러셔, 또렷한 아이라인. 맑은 발색이 포인트예요.", chips: ["#F4795B", "#FF9E5E", "#D64B4B"] }
      },
      drapeWorst: "#8A7A45"
    },
    spring_true: {
      name: "봄 트루", en: "SPRING TRUE", family: "spring", season: "봄 웜", t: 0.9, v: 0.55, c: 0.62,
      tagline: "따뜻하고 생기 있는 정통 웜 톤. 골드·카멜·테라코타가 피부의 노란빛을 살려 줍니다.",
      cardLine: "골드와 따뜻한 테라코타가 나를 가장 자연스럽게 만드는 사람.",
      traits: [
        "피부의 노란빛이 뚜렷하고, 햇볕에 그을리면 갈색으로 예쁘게 탑니다.",
        "골드 주얼리와 따뜻한 갈색 머리가 자연스럽게 어울립니다.",
        "카멜·테라코타·골든 옐로 같은 <b>따뜻한 중간 톤</b>이 잘 받습니다.",
        "푸른기 강한 네이비·로즈우드는 얼굴을 창백하게 만들 수 있어요."
      ],
      best: [
        { hex: "#F4A261", n: "캐멀오렌지" }, { hex: "#F6C667", n: "골든" }, { hex: "#E9C46A", n: "샌드" },
        { hex: "#A8C69F", n: "세이지" }, { hex: "#7FBFA6", n: "제이드" }, { hex: "#6FA8DC", n: "스카이" },
        { hex: "#E76F51", n: "테라코타" }, { hex: "#F7EBD5", n: "바닐라" }
      ],
      worst: [
        { hex: "#1C1C24", n: "블랙" }, { hex: "#7B2E4A", n: "로즈우드" },
        { hex: "#3A4E6B", n: "네이비" }, { hex: "#8B8FA3", n: "쿨그레이" }
      ],
      style: {
        clothes: { text: "카멜 코트, 테라코타 니트, 따뜻한 베이지 팬츠. 데님은 밝은 워시가 잘 맞습니다.", chips: ["#C98A4B", "#E9C46A", "#E76F51"] },
        hair: { text: "따뜻한 갈색, 캐러멜 브라운, 구리빛 하이라이트. 푸른기 도는 애쉬는 피하세요.", chips: ["#8A5A3B", "#B5713F", "#C9905A"] },
        acc: { text: "옐로 골드, 우드·가죽 소품, 앰버 스톤. 매트한 질감이 잘 어울립니다.", chips: ["#C89B4B", "#9C6B3F", "#E0B96A"] },
        makeup: { text: "브릭·테라코타 립, 웜 브라운 섀도, 골드 하이라이터. 복숭아 블러셔가 포인트.", chips: ["#C9624A", "#B07A4A", "#E0A15F"] }
      },
      drapeWorst: "#B01B45"
    },
    summer_light: {
      name: "여름 라이트", en: "SUMMER LIGHT", family: "summer", season: "여름 쿨", t: -0.55, v: 0.84, c: 0.4,
      tagline: "안개 낀 아침 같은 부드러운 쿨 톤. 파우더 블루와 라벤더가 얼굴을 맑고 투명하게 만듭니다.",
      cardLine: "파우더 블루와 라벤더가 나를 투명하게 만드는 사람.",
      traits: [
        "피부에 분홍빛이 돌고, 햇볕에는 붉게 익다가 금방 돌아옵니다.",
        "부드러운 흑발이나 애쉬 브라운, 회갈색 눈이 잘 어울립니다.",
        "파스텔처럼 <b>연하고 푸른기 도는 색</b>이 얼굴을 맑게 합니다.",
        "노란기 강한 오렌지·머스터드는 얼굴을 누렇게 보이게 할 수 있어요."
      ],
      best: [
        { hex: "#CFE3F2", n: "파우더블루" }, { hex: "#D8CBE8", n: "라벤더" }, { hex: "#F3C9D6", n: "로즈" },
        { hex: "#BFE0D6", n: "아쿠아민트" }, { hex: "#E8E3DA", n: "오트밀" }, { hex: "#C9D8C4", n: "세이지그레이" },
        { hex: "#B9C8E8", n: "페리윙클" }, { hex: "#F6EFF2", n: "화이트핑크" }
      ],
      worst: [
        { hex: "#B5651D", n: "번트오렌지" }, { hex: "#8C6B2F", n: "머스터드" },
        { hex: "#2F2A26", n: "블랙브라운" }, { hex: "#A33A2B", n: "브릭" }
      ],
      style: {
        clothes: { text: "파우더 블루 셔츠, 라벤더 니트, 오프화이트 팬츠. 부드러운 소재의 레이어드가 좋습니다.", chips: ["#CFE3F2", "#D8CBE8", "#E8E3DA"] },
        hair: { text: "애쉬 브라운·쿨 브라운, 무광 흑갈색. 붉은 염색은 얼굴을 붉게 띄게 할 수 있어요.", chips: ["#6A5A52", "#7B6A60", "#4A4240"] },
        acc: { text: "실버·화이트 골드, 펄, 작은 큐빅. 광택보다 은은한 빛이 잘 맞습니다.", chips: ["#D9DDE2", "#C9CFE0", "#E7E2EA"] },
        makeup: { text: "로즈 블러셔, 쿨 핑크 립, 회갈색 브라우. 보랏빛 섀도가 은은하게 잘 받아요.", chips: ["#E3A3B4", "#C9788F", "#A98F9E"] }
      },
      drapeWorst: "#C08A55"
    },
    summer_muted: {
      name: "여름 뮤트", en: "SUMMER MUTED", family: "summer", season: "여름 쿨", t: -0.6, v: 0.52, c: 0.2,
      tagline: "회색빛을 머금은 차분한 쿨 톤. 더스티 로즈와 그레이지가 얼굴을 편안하게 감싸 줍니다.",
      cardLine: "더스티 로즈와 그레이지가 나를 편안하게 감싸는 사람.",
      traits: [
        "피부의 붉은기와 노란기가 모두 은은해 색이 쉽게 튀지 않습니다.",
        "부드러운 회갈색 머리, 흐린 빛의 눈동자가 잘 어울립니다.",
        "채도를 낮춘 <b>회색 섞인 색</b>에서 얼굴이 가장 차분해집니다.",
        "형광·원색처럼 강한 색은 얼굴이 떠 보일 수 있어요."
      ],
      best: [
        { hex: "#A7B3B8", n: "더스티블루" }, { hex: "#B1A6B8", n: "모브" }, { hex: "#C99AA6", n: "더스티로즈" },
        { hex: "#93A99C", n: "세이지" }, { hex: "#C7BFAF", n: "토프" }, { hex: "#8F9BA8", n: "슬레이트블루" },
        { hex: "#D6C7C2", n: "파우더핑크" }, { hex: "#B8B0A3", n: "그레이지" }
      ],
      worst: [
        { hex: "#FF3D00", n: "비비드오렌지" }, { hex: "#FFD400", n: "레몬옐로" },
        { hex: "#0B3D91", n: "로열블루" }, { hex: "#D50032", n: "마젠타" }
      ],
      style: {
        clothes: { text: "그레이지 니트, 더스티 로즈 셔츠, 슬레이트 팬츠. 톤을 낮춘 무채색 배색이 좋습니다.", chips: ["#B8B0A3", "#C99AA6", "#8F9BA8"] },
        hair: { text: "애쉬 브라운·그레이 브라운, 무광 흑갈색. 붉은기 강한 염색은 피하세요.", chips: ["#6E6260", "#857871", "#57504D"] },
        acc: { text: "매트 실버, 무광 메탈, 회색 펄. 반짝이는 골드는 은은하게만.", chips: ["#Bfc0c2", "#9FA5AC", "#D6CFC7"] },
        makeup: { text: "모브 블러셔, MLBB 립, 스모키 브라운. 채도 낮은 로즈가 잘 받습니다.", chips: ["#B98C97", "#A98086", "#8E777F"] }
      },
      drapeWorst: "#EFD36E"
    },
    summer_true: {
      name: "여름 트루", en: "SUMMER TRUE", family: "summer", season: "여름 쿨", t: -0.82, v: 0.62, c: 0.44,
      tagline: "푸른기가 또렷한 정통 쿨 톤. 스카이 블루와 소프트 바이올렛이 피부를 깨끗하게 보여 줍니다.",
      cardLine: "스카이 블루와 소프트 바이올렛이 나를 깨끗하게 만드는 사람.",
      traits: [
        "피부가 붉게 상기되기 쉽고, 햇볕에 그을리면 붉은 갈색이 됩니다.",
        "푸른기 도는 흑발이나 회색빛 눈이 잘 어울립니다.",
        "스카이·라벤더·로즈처럼 <b>차갑고 맑은 색</b>이 얼굴을 깨끗하게 합니다.",
        "따뜻한 노랑·주황 계열은 얼굴을 칙칙하게 만들 수 있어요."
      ],
      best: [
        { hex: "#8FB8DE", n: "스카이" }, { hex: "#9C8FC4", n: "소프트바이올렛" }, { hex: "#D98BA0", n: "로즈핑크" },
        { hex: "#7FB3A8", n: "씨그린" }, { hex: "#A9B7C6", n: "블루그레이" }, { hex: "#E5DDEB", n: "라일락미스트" },
        { hex: "#C0D6E8", n: "아이스블루" }, { hex: "#DCD5C5", n: "샌드베이지" }
      ],
      worst: [
        { hex: "#C1440E", n: "오렌지레드" }, { hex: "#B8860B", n: "골든로드" },
        { hex: "#3B2A1E", n: "다크브라운" }, { hex: "#556B2F", n: "올리브" }
      ],
      style: {
        clothes: { text: "스카이 셔츠, 소프트 바이올렛 니트, 블루그레이 코트. 차분한 쿨 컬러 배색이 좋습니다.", chips: ["#8FB8DE", "#9C8FC4", "#A9B7C6"] },
        hair: { text: "푸른기 도는 흑발, 애쉬 브라운, 블루 블랙. 붉은 브라운은 피하는 편이 좋아요.", chips: ["#3A3B44", "#5A564F", "#6E6A6A"] },
        acc: { text: "실버·플래티넘, 화이트 골드, 블루 사파이어. 차가운 광택이 잘 맞습니다.", chips: ["#cdd3da", "#93A7C4", "#E9EDF2"] },
        makeup: { text: "로즈·쿨 핑크 립, 라벤더 섀도, 차분한 브라운 아이라인. 홍조를 살짝 가려 주세요.", chips: ["#D97F99", "#B08BB8", "#98A9C4"] }
      },
      drapeWorst: "#97473A"
    },
    autumn_muted: {
      name: "가을 뮤트", en: "AUTUMN MUTED", family: "autumn", season: "가을 웜", t: 0.62, v: 0.38, c: 0.28,
      tagline: "낮게 가라앉은 가을 숲의 톤. 카멜·모스·브라운이 피부와 자연스럽게 이어집니다.",
      cardLine: "카멜과 모스 그린이 나를 가장 편안하게 만드는 사람.",
      traits: [
        "피부의 노란빛이 은은하게 가라앉아 있고, 탠이 자연스럽습니다.",
        "부드러운 흑갈색 머리와 깊이 있는 눈매가 잘 어울립니다.",
        "채도를 낮춘 <b>흙빛·카멜 계열</b>에서 얼굴이 안정됩니다.",
        "파스텔·비비드한 색은 얼굴이 떠 보이거나 칙칙해질 수 있어요."
      ],
      best: [
        { hex: "#A9764F", n: "카멜" }, { hex: "#8C7B4A", n: "올리브브라운" }, { hex: "#9C6B5A", n: "로즈브라운" },
        { hex: "#7E8C6A", n: "모스그린" }, { hex: "#B08E6A", n: "샌드" }, { hex: "#6E5A4B", n: "토프브라운" },
        { hex: "#A85C4A", n: "브릭소프트" }, { hex: "#CBB89A", n: "오트" }
      ],
      worst: [
        { hex: "#C9E6F5", n: "아이스블루" }, { hex: "#F5B7D0", n: "베이비핑크" },
        { hex: "#D8B4F8", n: "라일락" }, { hex: "#FFFFFF", n: "퓨어화이트" }
      ],
      style: {
        clothes: { text: "카멜 코트, 올리브 셔츠, 브라운 니트. 질감이 살아 있는 소재의 톤온톤이 좋습니다.", chips: ["#A9764F", "#8C7B4A", "#6E5A4B"] },
        hair: { text: "브라운·흑갈색, 밤색 하이라이트. 회색기 강한 애쉬는 얼굴을 흐리게 할 수 있어요.", chips: ["#5C4634", "#6E4A2F", "#8A6A4A"] },
        acc: { text: "브론즈·매트 골드, 우드·가죽, 타이거아이. 자연스러운 질감이 잘 어울립니다.", chips: ["#A97B45", "#7C5A3A", "#C9A06A"] },
        makeup: { text: "브릭·모브 브라운 립, 카카오 섀도, 오렌지빛 블러셔. 매트한 질감이 좋습니다.", chips: ["#A65B45", "#8A6248", "#C08A6A"] }
      },
      drapeWorst: "#C7DBEA"
    },
    autumn_true: {
      name: "가을 트루", en: "AUTUMN TRUE", family: "autumn", season: "가을 웜", t: 0.88, v: 0.3, c: 0.5,
      tagline: "깊고 풍부한 웜 톤. 시나몬·러스트·포레스트가 얼굴에 깊이와 온기를 더합니다.",
      cardLine: "시나몬과 러스트가 나에게 깊이를 더하는 사람.",
      traits: [
        "피부에 따뜻한 노란기와 붉은기가 함께 있고, 탠이 잘 됩니다.",
        "짙은 갈색 머리와 진한 눈동자가 잘 어울립니다.",
        "시나몬·러스트·올리브처럼 <b>깊고 따뜻한 색</b>이 얼굴을 살립니다.",
        "차가운 파스텔·회색은 얼굴을 창백하게 만들 수 있어요."
      ],
      best: [
        { hex: "#C0803F", n: "카라멜" }, { hex: "#A9602B", n: "시나몬" }, { hex: "#7D6A3A", n: "올리브" },
        { hex: "#B08D2F", n: "골든머스터드" }, { hex: "#8A5A3B", n: "코코아" }, { hex: "#5E6E43", n: "포레스트올리브" },
        { hex: "#C25B3A", n: "테라코타" }, { hex: "#E8D3B0", n: "샌드크림" }
      ],
      worst: [
        { hex: "#B8C8D8", n: "파우더블루" }, { hex: "#E6A8C4", n: "오키드핑크" },
        { hex: "#8F7FB5", n: "바이올렛" }, { hex: "#6B6B70", n: "쿨그레이" }
      ],
      style: {
        clothes: { text: "러스트 니트, 올리브 재킷, 코코아 팬츠. 매트한 울·스웨이드가 잘 맞습니다.", chips: ["#C25B3A", "#7D6A3A", "#8A5A3B"] },
        hair: { text: "딥 브라운, 체스넛, 구리빛 브라운. 밝은 애쉬 블론드는 피하세요.", chips: ["#4B3324", "#6B4227", "#8A5A32"] },
        acc: { text: "브론즈, 앤티크 골드, 가죽 스트랩, 우드 비즈. 묵직한 소품이 잘 어울립니다.", chips: ["#9C6B2F", "#6E4A2F", "#B08A4A"] },
        makeup: { text: "브릭 레드 립, 코코아 브라운 섀도, 테라코타 블러셔. 매트 립이 포인트.", chips: ["#A63E2E", "#8A5535", "#C0764A"] }
      },
      drapeWorst: "#B01B45"
    },
    autumn_deep: {
      name: "가을 딥", en: "AUTUMN DEEP", family: "autumn", season: "가을 웜", t: 0.58, v: 0.12, c: 0.42,
      tagline: "어두운 갈색과 버건디가 어울리는 깊은 웜 톤. 짙은 색에서 눈빛과 윤기가 살아납니다.",
      cardLine: "에스프레소와 러스트가 나를 깊고 선명하게 만드는 사람.",
      traits: [
        "피부가 짙고 깊은 편이며, 노란기와 붉은기가 함께 있습니다.",
        "짙은 흑갈색 머리와 깊은 눈동자가 특징입니다.",
        "에스프레소·딥 올리브·러스트 같은 <b>어두운 웜 컬러</b>가 잘 받습니다.",
        "연한 파스텔은 얼굴이 떠 보이고 힘이 빠져 보일 수 있어요."
      ],
      best: [
        { hex: "#6E3B22", n: "다크시나몬" }, { hex: "#7A4A2B", n: "브라운" }, { hex: "#5A4A2E", n: "딥올리브" },
        { hex: "#8A3B2A", n: "러스트" }, { hex: "#4A2E24", n: "에스프레소" }, { hex: "#6B5A32", n: "카키골드" },
        { hex: "#3F4A32", n: "딥모스" }, { hex: "#B07A4A", n: "캐멀라이트" }
      ],
      worst: [
        { hex: "#F2D9E6", n: "베이비핑크" }, { hex: "#CFE7F7", n: "아이스블루" },
        { hex: "#E7E2DA", n: "쿨화이트" }, { hex: "#C0B4D8", n: "라일락" }
      ],
      style: {
        clothes: { text: "에스프레소 코트, 러스트 니트, 딥 올리브 팬츠. 짙은 색을 두 겹으로 겹쳐도 좋습니다.", chips: ["#4A2E24", "#8A3B2A", "#5A4A2E"] },
        hair: { text: "흑갈색·다크 체스넛. 밝게 염색하기보다 깊은 갈색을 유지하는 편이 좋아요.", chips: ["#2E201A", "#4A2F22", "#633F2A"] },
        acc: { text: "브론즈·앤티크 골드, 다크 우드, 앰버. 크고 묵직한 소품이 잘 어울립니다.", chips: ["#8A5A2A", "#5A3A25", "#A87840"] },
        makeup: { text: "딥 버건디·브릭 립, 다크 브라운 섀도, 구릿빛 하이라이터. 눈썹을 또렷하게.", chips: ["#7B2A28", "#5C3A2A", "#A8633C"] }
      },
      drapeWorst: "#E7B9C6"
    },
    winter_bright: {
      name: "겨울 브라이트", en: "WINTER BRIGHT", family: "winter", season: "겨울 쿨", t: -0.7, v: 0.6, c: 0.82,
      tagline: "차갑고 선명한 대비의 톤. 로열 블루·체리 레드가 얼굴을 또렷하게 비춥니다.",
      cardLine: "로열 블루와 체리 레드가 나를 또렷하게 비추는 사람.",
      traits: [
        "피부가 맑고 푸른기가 돌며, 붉은기가 쉽게 올라옵니다.",
        "흑발과 검은 눈동자, 또는 푸른빛 도는 눈이 잘 어울립니다.",
        "로열 블루·마젠타·에메랄드 같은 <b>차갑고 선명한 색</b>이 얼굴을 살립니다.",
        "카멜·베이지처럼 노란기 강한 색은 얼굴을 흐리게 합니다."
      ],
      best: [
        { hex: "#1B2A6B", n: "로열블루" }, { hex: "#D6003C", n: "체리레드" }, { hex: "#E6007E", n: "마젠타" },
        { hex: "#00695C", n: "에메랄드" }, { hex: "#4A148C", n: "퍼플" }, { hex: "#0091EA", n: "일렉트릭블루" },
        { hex: "#F50057", n: "핑크" }, { hex: "#F5F5F5", n: "퓨어화이트" }
      ],
      worst: [
        { hex: "#C8A27A", n: "카멜" }, { hex: "#A89B7B", n: "올리브베이지" },
        { hex: "#D9BFA8", n: "살구" }, { hex: "#B0A08A", n: "토프" }
      ],
      style: {
        clothes: { text: "로열 블루 셔츠, 블랙 재킷, 퓨어 화이트 티. 강한 대비의 단색 배색이 좋습니다.", chips: ["#1B2A6B", "#111214", "#F5F5F5"] },
        hair: { text: "윤기 있는 블루 블랙, 푸른기 도는 흑발. 붉은 브라운은 대비를 흐립니다.", chips: ["#15161C", "#232433", "#3A3B4A"] },
        acc: { text: "실버·플래티넘, 크리스털, 블루 사파이어. 날카롭고 광택 있는 소품이 잘 맞습니다.", chips: ["#C3CBD6", "#5F7CB8", "#E8EDF2"] },
        makeup: { text: "체리·마젠타 립, 블랙 아이라인, 투명한 피부 표현. 대비를 살리는 메이크업이 포인트.", chips: ["#C4003C", "#8A0F4A", "#E23B71"] }
      },
      drapeWorst: "#C08A55"
    },
    winter_true: {
      name: "겨울 트루", en: "WINTER TRUE", family: "winter", season: "겨울 쿨", t: -0.86, v: 0.36, c: 0.56,
      tagline: "깊고 차가운 정통 쿨 톤. 네이비·와인·딥 퍼플이 얼굴에 힘과 세련됨을 더합니다.",
      cardLine: "네이비와 와인이 나에게 세련된 힘을 더하는 사람.",
      traits: [
        "피부의 푸른기가 뚜렷하고, 햇볕에 붉게 익기만 하고 잘 타지 않습니다.",
        "짙은 흑발과 검은 눈동자, 혹은 회색빛 눈이 잘 어울립니다.",
        "네이비·와인·딥 퍼플 같은 <b>어둡고 차가운 색</b>이 잘 받습니다.",
        "오렌지·카멜 같은 따뜻한 색은 얼굴을 칙칙하게 만들 수 있어요."
      ],
      best: [
        { hex: "#0D1B4C", n: "네이비" }, { hex: "#A1123A", n: "와인레드" }, { hex: "#6A1B9A", n: "딥퍼플" },
        { hex: "#00565B", n: "틸" }, { hex: "#22303F", n: "차콜블루" }, { hex: "#7A0E2E", n: "버건디" },
        { hex: "#2F4B7C", n: "로열미드" }, { hex: "#E8E8EC", n: "쿨화이트" }
      ],
      worst: [
        { hex: "#E8B48C", n: "살구" }, { hex: "#C99A4B", n: "머스터드" },
        { hex: "#A58B5C", n: "카멜" }, { hex: "#8FA36B", n: "세이지" }
      ],
      style: {
        clothes: { text: "네이비 수트, 와인 니트, 차콜 코트. 어두운 색을 깔끔하게 떨어지는 실루엣으로.", chips: ["#0D1B4C", "#A1123A", "#22303F"] },
        hair: { text: "블루 블랙, 다크 브라운, 차분한 흑발. 밝은 금발이나 붉은 염색은 피하세요.", chips: ["#14151B", "#2A2A33", "#443F3D"] },
        acc: { text: "실버, 플래티넘, 다이아·사파이어. 매끈한 메탈과 펄이 잘 어울립니다.", chips: ["#C6CDD6", "#8FA0B8", "#E6EAF0"] },
        makeup: { text: "와인·버건디 립, 쿨 브라운 섀도, 또렷한 아이라인. 홍조는 차분히 정돈하세요.", chips: ["#8E1B3A", "#6B4A5A", "#B08A98"] }
      },
      drapeWorst: "#F6C9AE"
    },
    winter_deep: {
      name: "겨울 딥", en: "WINTER DEEP", family: "winter", season: "겨울 쿨", t: -0.62, v: 0.1, c: 0.64,
      tagline: "가장 깊고 차가운 톤. 미드나이트·딥 버건디·딥 에메랄드가 얼굴을 강하게 살립니다.",
      cardLine: "미드나이트와 딥 버건디가 나를 강하고 깊게 만드는 사람.",
      traits: [
        "피부가 짙고 푸른기가 돌며, 색이 깊게 얹힙니다.",
        "짙은 흑발과 검은 눈동자, 강한 눈매가 잘 어울립니다.",
        "미드나이트·딥 버건디·딥 에메랄드 같은 <b>가장 어두운 쿨 컬러</b>가 잘 받습니다.",
        "파스텔·피치처럼 밝고 따뜻한 색은 얼굴이 떠 보일 수 있어요."
      ],
      best: [
        { hex: "#5B0E2D", n: "딥버건디" }, { hex: "#1A1A2E", n: "미드나이트" }, { hex: "#0B3D2E", n: "딥에메랄드" },
        { hex: "#3B1F5C", n: "딥플럼" }, { hex: "#12324F", n: "딥네이비" }, { hex: "#6B0F1A", n: "다크레드" },
        { hex: "#2A2A2A", n: "차콜" }, { hex: "#C9C2D8", n: "쿨라벤더그레이" }
      ],
      worst: [
        { hex: "#F7C6A3", n: "피치" }, { hex: "#F1D46B", n: "버터옐로" },
        { hex: "#BFD8A8", n: "라이트그린" }, { hex: "#E8C7B8", n: "샌드" }
      ],
      style: {
        clothes: { text: "미드나이트 코트, 딥 버건디 니트, 블랙 팬츠. 짙은 색을 겹쳐도 무겁지 않게.", chips: ["#1A1A2E", "#5B0E2D", "#0B3D2E"] },
        hair: { text: "블루 블랙, 흑발, 다크 애쉬 브라운. 밝은 색보다 깊은 색이 얼굴을 살립니다.", chips: ["#0F1014", "#1E1F26", "#2E2A2A"] },
        acc: { text: "건메탈·실버, 블랙 스톤, 다크 펄. 크고 대담한 디자인이 잘 어울립니다.", chips: ["#6B6F76", "#2B2D33", "#9AA1AC"] },
        makeup: { text: "딥 버건디·플럼 립, 스모키 아이, 매트 피부 표현. 강한 대비가 포인트.", chips: ["#5C0E24", "#3A2438", "#8A5A68"] }
      },
      drapeWorst: "#EFD36E"
    }
  };

  var SEASON_LABEL = { spring: "봄 웜", summer: "여름 쿨", autumn: "가을 웜", winter: "겨울 쿨" };

  /* ------------------------------------------------------- daily outfits */
  /* [본문, [색1, 색2, 색3]] / combos: [이름, 설명, [[부위, HEX], ...]] */
  var DAILY = {
    spring_light: {
      top: ["아이보리·크림 티, 살구빛 맨투맨. 순백보다 크림이 얼굴을 부드럽게 받쳐 줍니다.", ["#F5E9D7", "#FFD9C0", "#F6C6B4"]],
      outer: ["오트밀·연베이지 재킷, 밝은 데님 재킷. 검정 아우터는 얼굴이 무거워 보일 수 있어요.", ["#E9DCC6", "#BFD9F2", "#F3CBB6"]],
      knit: ["크림 니트, 연노랑·민트 셔츠. 가볍고 밝은 톤이 잘 맞습니다.", ["#FFF4E0", "#FFE08A", "#BFE0D6"]],
      pants: ["밝은 데님, 오트밀 치노. 검정 팬츠보다 한 톤 밝은 색이 좋아요.", ["#BFD9F2", "#E8DCC8", "#D2C3A8"]],
      glasses: ["골드·로즈골드 얇은 메탈테, 투명·살구빛 뿔테. 검정 뿔테는 가볍게만.", ["#D9B36A", "#E8C3B0", "#EFE6D8"]],
      hair: ["밝은 갈색·꿀빛 브라운, 밀크티 브라운. 새까만 염색은 피하세요.", ["#B9895A", "#D3A97E", "#8C6A4A"]],
      combos: [
        ["데일리", "크림 티 + 밝은 데님 + 살구 가디건. 가장 편하게 얼굴이 살아나는 조합.", [["상의", "#F5E9D7"], ["하의", "#BFD9F2"], ["아우터", "#F6C6B4"]]],
        ["단정한 날", "아이보리 셔츠 + 베이지 슬랙스 + 연한 재킷.", [["셔츠", "#FFF4E0"], ["슬랙스", "#E8DCC8"], ["재킷", "#E9DCC6"]]],
        ["주말 외출", "새싹빛 맨투맨 + 크림 팬츠 + 라일락 가방.", [["맨투맨", "#BEE3B0"], ["팬츠", "#F5E9D7"], ["가방", "#E8C7E0"]]]
      ]
    },
    spring_bright: {
      top: ["코랄·오렌지 티, 선명한 옐로 맨투맨. 원색에 가까운 단색이 얼굴을 또렷하게 합니다.", ["#FF7F50", "#FFC61A", "#FFF4E0"]],
      outer: ["크림·아이보리 재킷에 선명한 포인트. 검정 대신 밝은 컬러 아우터가 좋아요.", ["#FFF4E0", "#FF9EBB", "#22C1C3"]],
      knit: ["비비드한 터콰이즈·라임 니트, 흰 셔츠. 맑은 발색이 포인트.", ["#22C1C3", "#7BD389", "#F5F5F5"]],
      pants: ["밝은 데님, 아이보리·카키 치노. 무채색 팬츠로 컬러를 받쳐 주세요.", ["#BFD9F2", "#FFF4E0", "#C9C29A"]],
      glasses: ["골드 메탈테, 터콰이즈·코랄 포인트 뿔테. 얇고 반짝이는 테가 잘 맞아요.", ["#DDB24C", "#22C1C3", "#FF7F50"]],
      hair: ["윤기 있는 밝은 갈색·구리빛 브라운. 무광 애쉬는 생기를 줄일 수 있어요.", ["#B5713F", "#A85A32", "#D19A62"]],
      combos: [
        ["데일리", "코랄 티 + 밝은 데님 + 크림 재킷.", [["상의", "#FF7F50"], ["하의", "#BFD9F2"], ["아우터", "#FFF4E0"]]],
        ["단정한 날", "화이트 셔츠 + 네이비 슬랙스 + 골든 머플러.", [["셔츠", "#F5F5F5"], ["슬랙스", "#2F3F63"], ["머플러", "#FFC61A"]]],
        ["주말 외출", "라임 맨투맨 + 아이보리 팬츠 + 터콰이즈 가방.", [["맨투맨", "#7BD389"], ["팬츠", "#FFF4E0"], ["가방", "#22C1C3"]]]
      ]
    },
    spring_true: {
      top: ["테라코타·카멜 티, 따뜻한 오렌지 맨투맨. 살구빛보다 한 톤 진한 웜 컬러.", ["#E76F51", "#F4A261", "#F7EBD5"]],
      outer: ["카멜 코트, 브라운 스웨이드 재킷. 가죽·스웨이드 질감이 잘 맞습니다.", ["#C0803F", "#8A5A3B", "#E9C46A"]],
      knit: ["골든 옐로·세이지 니트, 따뜻한 베이지 셔츠.", ["#F6C667", "#A8C69F", "#F7EBD5"]],
      pants: ["카키·카멜 치노, 밝은 워시 데님. 검정보다 따뜻한 중간 톤.", ["#B08E6A", "#7D6A3A", "#BFD9F2"]],
      glasses: ["옐로 골드 메탈테, 캐멜·브라운 뿔테. 검정보다 갈색 계열이 자연스러워요.", ["#C89B4B", "#9C6B3F", "#5C4634"]],
      hair: ["캐러멜·구리빛 브라운, 따뜻한 밤색. 푸른기 도는 애쉬는 피하세요.", ["#8A5A3B", "#B5713F", "#6E4A2F"]],
      combos: [
        ["데일리", "카멜 니트 + 밝은 데님 + 테라코타 가방.", [["상의", "#C0803F"], ["하의", "#BFD9F2"], ["가방", "#C25B3A"]]],
        ["단정한 날", "아이보리 셔츠 + 올리브 슬랙스 + 카멜 코트.", [["셔츠", "#F7EBD5"], ["슬랙스", "#7D6A3A"], ["코트", "#C0803F"]]],
        ["주말 외출", "골든 옐로 맨투맨 + 브라운 팬츠 + 스니커즈.", [["맨투맨", "#F6C667"], ["팬츠", "#7A4A2B"], ["신발", "#F5E9D7"]]]
      ]
    },
    summer_light: {
      top: ["파우더 블루·라벤더 티, 오프화이트 맨투맨. 부드러운 파스텔이 얼굴을 맑게 해요.", ["#CFE3F2", "#D8CBE8", "#F6EFF2"]],
      outer: ["라이트 그레이·아이보리 재킷, 연한 데님 재킷. 검정은 부드러운 소재로만.", ["#E8E3DA", "#BFD9F2", "#D8CBE8"]],
      knit: ["라벤더·민트 니트, 화이트 셔츠. 가볍고 연한 톤이 좋아요.", ["#D8CBE8", "#BFE0D6", "#F6EFF2"]],
      pants: ["라이트 그레이 슬랙스, 연청 데님. 짙은 색보다 밝고 부드러운 팬츠.", ["#DCE0E6", "#BFD9F2", "#E8E3DA"]],
      glasses: ["실버·화이트 골드 얇은 메탈테, 투명·라벤더 뿔테. 검정 뿔테는 피하세요.", ["#CDD3DA", "#D8CBE8", "#E9EDF2"]],
      hair: ["애쉬 브라운·쿨 브라운, 무광 흑갈색. 붉은 염색은 얼굴을 붉게 띄게 해요.", ["#6A5A52", "#7B6A60", "#4A4240"]],
      combos: [
        ["데일리", "파우더 블루 셔츠 + 오프화이트 팬츠 + 라벤더 니트.", [["셔츠", "#CFE3F2"], ["팬츠", "#F6EFF2"], ["니트", "#D8CBE8"]]],
        ["단정한 날", "아이보리 셔츠 + 그레이 슬랙스 + 연한 재킷.", [["셔츠", "#F6EFF2"], ["슬랙스", "#DCE0E6"], ["재킷", "#E8E3DA"]]],
        ["주말 외출", "로즈핑크 맨투맨 + 연청 데님 + 실버 가방.", [["맨투맨", "#F3C9D6"], ["데님", "#C7DBEA"], ["가방", "#D9DDE2"]]]
      ]
    },
    summer_muted: {
      top: ["그레이지·더스티 로즈 티, 모브 맨투맨. 채도 낮은 색이 차분하게 감싸 줍니다.", ["#B8B0A3", "#C99AA6", "#B1A6B8"]],
      outer: ["슬레이트 그레이 재킷, 토프 코트. 광택보다 무광 소재가 좋아요.", ["#8F9BA8", "#C7BFAF", "#93A99C"]],
      knit: ["더스티 블루·세이지 니트, 오트밀 셔츠.", ["#A7B3B8", "#93A99C", "#C7BFAF"]],
      pants: ["그레이·토프 슬랙스, 무채색 치노.", ["#A9A8A4", "#C7BFAF", "#8F9BA8"]],
      glasses: ["매트 실버·건메탈 메탈테, 그레이·토프 뿔테. 검정은 얇은 테로.", ["#9FA5AC", "#8E8A82", "#C6C3BC"]],
      hair: ["애쉬 브라운·그레이 브라운, 무광 흑갈색.", ["#6E6260", "#857871", "#57504D"]],
      combos: [
        ["데일리", "그레이지 니트 + 토프 팬츠 + 모브 가방.", [["니트", "#B8B0A3"], ["팬츠", "#C7BFAF"], ["가방", "#B1A6B8"]]],
        ["단정한 날", "더스티 블루 셔츠 + 그레이 슬랙스 + 슬레이트 재킷.", [["셔츠", "#A7B3B8"], ["슬랙스", "#A9A8A4"], ["재킷", "#8F9BA8"]]],
        ["주말 외출", "더스티 로즈 맨투맨 + 오트밀 팬츠.", [["맨투맨", "#C99AA6"], ["팬츠", "#C7BFAF"], ["가방", "#93A99C"]]]
      ]
    },
    summer_true: {
      top: ["스카이 블루·로즈핑크 티, 소프트 바이올렛 맨투맨. 차갑고 맑은 색이 얼굴을 깨끗하게.", ["#8FB8DE", "#D98BA0", "#9C8FC4"]],
      outer: ["블루그레이 재킷, 네이비 코트. 차분한 쿨 컬러.", ["#A9B7C6", "#2F4B7C", "#B9C8E8"]],
      knit: ["아이스 블루·라일락 니트, 화이트 셔츠.", ["#C0D6E8", "#E5DDEB", "#F6EFF2"]],
      pants: ["블루그레이 슬랙스, 미드 데님.", ["#A9B7C6", "#8FB8DE", "#DCE0E6"]],
      glasses: ["실버·플래티넘 메탈테, 투명·블루 뿔테.", ["#CDD3DA", "#B9C8E8", "#E9EDF2"]],
      hair: ["푸른기 도는 흑발, 애쉬 브라운, 블루 블랙.", ["#3A3B44", "#5A564F", "#6E6A6A"]],
      combos: [
        ["데일리", "스카이 셔츠 + 그레이 팬츠 + 로즈 가디건.", [["셔츠", "#8FB8DE"], ["팬츠", "#A9B7C6"], ["가디건", "#D98BA0"]]],
        ["단정한 날", "화이트 셔츠 + 네이비 슬랙스 + 블루그레이 재킷.", [["셔츠", "#F6EFF2"], ["슬랙스", "#2F4B7C"], ["재킷", "#A9B7C6"]]],
        ["주말 외출", "소프트 바이올렛 맨투맨 + 연청 데님.", [["맨투맨", "#9C8FC4"], ["데님", "#C0D6E8"], ["가방", "#E5DDEB"]]]
      ]
    },
    autumn_muted: {
      top: ["카멜·올리브 티, 브릭 맨투맨. 채도 낮은 흙빛이 얼굴과 자연스럽게 이어집니다.", ["#A9764F", "#8C7B4A", "#A85C4A"]],
      outer: ["카멜 코트, 올리브 야상·재킷. 매트한 울·스웨이드가 잘 맞아요.", ["#A9764F", "#7E8C6A", "#6E5A4B"]],
      knit: ["브라운·모스 니트, 오트밀 셔츠.", ["#6E5A4B", "#7E8C6A", "#CBB89A"]],
      pants: ["카키·브라운 치노, 딥 인디고 데님.", ["#8C7B4A", "#6E5A4B", "#3F4A5A"]],
      glasses: ["브론즈·매트 골드 메탈테, 카멜·브라운 뿔테. 블랙은 갈색 계열로.", ["#A97B45", "#7C5A3A", "#5C4634"]],
      hair: ["브라운·흑갈색, 밤색 하이라이트. 회색기 강한 애쉬는 피하세요.", ["#5C4634", "#6E4A2F", "#8A6A4A"]],
      combos: [
        ["데일리", "카멜 니트 + 올리브 치노 + 브라운 가방.", [["니트", "#A9764F"], ["치노", "#8C7B4A"], ["가방", "#6E5A4B"]]],
        ["단정한 날", "오트밀 셔츠 + 브라운 슬랙스 + 카멜 코트.", [["셔츠", "#CBB89A"], ["슬랙스", "#6E5A4B"], ["코트", "#A9764F"]]],
        ["주말 외출", "모스 그린 맨투맨 + 딥 인디고 데님.", [["맨투맨", "#7E8C6A"], ["데님", "#3F4A5A"], ["가방", "#CBB89A"]]]
      ]
    },
    autumn_true: {
      top: ["러스트·테라코타 티, 코코아 맨투맨. 깊고 따뜻한 색이 얼굴을 살립니다.", ["#C25B3A", "#8A5A3B", "#A9602B"]],
      outer: ["카멜·러스트 코트, 브라운 가죽 재킷. 질감 있는 소재가 좋아요.", ["#C0803F", "#C25B3A", "#6E3B22"]],
      knit: ["골든 머스터드·올리브 니트, 샌드 셔츠.", ["#B08D2F", "#7D6A3A", "#E8D3B0"]],
      pants: ["코코아·딥 브라운 팬츠, 딥 인디고 데님.", ["#8A5A3B", "#4A2E24", "#2F3F55"]],
      glasses: ["앤티크 골드·브론즈 메탈테, 브라운·카멜 뿔테.", ["#9C6B2F", "#7C5A3A", "#B08A4A"]],
      hair: ["딥 브라운·체스넛·구리빛 브라운. 밝은 애쉬 블론드는 피하세요.", ["#4B3324", "#6B4227", "#8A5A32"]],
      combos: [
        ["데일리", "러스트 니트 + 딥 인디고 데님 + 코코아 재킷.", [["니트", "#C25B3A"], ["데님", "#2F3F55"], ["재킷", "#8A5A3B"]]],
        ["단정한 날", "샌드 셔츠 + 올리브 슬랙스 + 카멜 코트.", [["셔츠", "#E8D3B0"], ["슬랙스", "#7D6A3A"], ["코트", "#C0803F"]]],
        ["주말 외출", "테라코타 맨투맨 + 브라운 팬츠.", [["맨투맨", "#C25B3A"], ["팬츠", "#8A5A3B"], ["가방", "#E8D3B0"]]]
      ]
    },
    autumn_deep: {
      top: ["에스프레소·러스트 티, 딥 브라운 맨투맨. 어두운 웜 컬러가 눈빛을 살립니다.", ["#4A2E24", "#8A3B2A", "#6E3B22"]],
      outer: ["에스프레소·딥 올리브 코트, 다크 브라운 가죽 재킷.", ["#4A2E24", "#3F4A32", "#5A3A25"]],
      knit: ["다크 브라운·카키 골드 니트, 딥 베이지 셔츠.", ["#5A3A25", "#6B5A32", "#B07A4A"]],
      pants: ["에스프레소·딥 올리브 팬츠, 딥 인디고 데님.", ["#4A2E24", "#3F4A32", "#23324A"]],
      glasses: ["브론즈·앤티크 골드, 다크 브라운·블랙 브라운 뿔테.", ["#8A5A2A", "#4A3020", "#7C5A3A"]],
      hair: ["흑갈색·다크 체스넛. 밝게 염색하기보다 깊은 갈색을 유지.", ["#2E201A", "#4A2F22", "#633F2A"]],
      combos: [
        ["데일리", "딥 브라운 니트 + 딥 올리브 팬츠 + 러스트 머플러.", [["니트", "#6E3B22"], ["팬츠", "#3F4A32"], ["머플러", "#8A3B2A"]]],
        ["단정한 날", "딥 베이지 셔츠 + 에스프레소 슬랙스 + 코트.", [["셔츠", "#B07A4A"], ["슬랙스", "#4A2E24"], ["코트", "#5A4A2E"]]],
        ["주말 외출", "카키 골드 맨투맨 + 다크 데님.", [["맨투맨", "#6B5A32"], ["데님", "#23324A"], ["가방", "#4A2E24"]]]
      ]
    },
    winter_bright: {
      top: ["로열 블루·체리 레드 티, 퓨어 화이트 맨투맨. 선명한 대비가 얼굴을 또렷하게.", ["#1B2A6B", "#D6003C", "#F5F5F5"]],
      outer: ["블랙·네이비 재킷, 화이트 코트. 강한 대비의 단색이 좋아요.", ["#111214", "#1B2A6B", "#F5F5F5"]],
      knit: ["마젠타·에메랄드 니트, 화이트 셔츠.", ["#E6007E", "#00695C", "#F5F5F5"]],
      pants: ["블랙 슬랙스, 딥 네이비 데님.", ["#111214", "#1B2A6B", "#22303F"]],
      glasses: ["실버·플래티넘 메탈테, 블랙 뿔테, 투명 테.", ["#C3CBD6", "#15161C", "#E8EDF2"]],
      hair: ["윤기 있는 블루 블랙, 푸른기 도는 흑발. 붉은 브라운은 피하세요.", ["#15161C", "#232433", "#3A3B4A"]],
      combos: [
        ["데일리", "화이트 티 + 블랙 팬츠 + 로열 블루 재킷.", [["상의", "#F5F5F5"], ["팬츠", "#111214"], ["재킷", "#1B2A6B"]]],
        ["단정한 날", "화이트 셔츠 + 네이비 슬랙스 + 블랙 코트.", [["셔츠", "#F5F5F5"], ["슬랙스", "#1B2A6B"], ["코트", "#111214"]]],
        ["주말 외출", "체리 레드 맨투맨 + 딥 데님.", [["맨투맨", "#D6003C"], ["데님", "#22303F"], ["가방", "#F5F5F5"]]]
      ]
    },
    winter_true: {
      top: ["네이비·와인 티, 차콜 맨투맨. 어둡고 차가운 색이 세련되게 받쳐 줍니다.", ["#0D1B4C", "#A1123A", "#22303F"]],
      outer: ["네이비·차콜 코트, 블랙 재킷. 매끈한 실루엣이 좋아요.", ["#0D1B4C", "#22303F", "#15161C"]],
      knit: ["딥 퍼플·틸 니트, 쿨 화이트 셔츠.", ["#6A1B9A", "#00565B", "#E8E8EC"]],
      pants: ["차콜·네이비 슬랙스, 블랙 데님.", ["#22303F", "#0D1B4C", "#15161C"]],
      glasses: ["실버·플래티넘 메탈테, 네이비·블랙 뿔테.", ["#C6CDD6", "#1A2440", "#15161C"]],
      hair: ["블루 블랙, 다크 브라운, 차분한 흑발.", ["#14151B", "#2A2A33", "#443F3D"]],
      combos: [
        ["데일리", "네이비 니트 + 차콜 슬랙스 + 블랙 코트.", [["니트", "#0D1B4C"], ["슬랙스", "#22303F"], ["코트", "#15161C"]]],
        ["단정한 날", "쿨 화이트 셔츠 + 네이비 수트 + 와인 타이.", [["셔츠", "#E8E8EC"], ["수트", "#0D1B4C"], ["타이", "#A1123A"]]],
        ["주말 외출", "틸 맨투맨 + 블랙 데님.", [["맨투맨", "#00565B"], ["데님", "#15161C"], ["가방", "#E8E8EC"]]]
      ]
    },
    winter_deep: {
      top: ["미드나이트·딥 버건디 티, 딥 에메랄드 맨투맨. 가장 어두운 쿨 컬러가 얼굴을 강하게.", ["#1A1A2E", "#5B0E2D", "#0B3D2E"]],
      outer: ["미드나이트·블랙 코트, 딥 플럼 재킷.", ["#1A1A2E", "#111214", "#3B1F5C"]],
      knit: ["딥 플럼·딥 네이비 니트, 쿨 그레이 셔츠.", ["#3B1F5C", "#12324F", "#C9C2D8"]],
      pants: ["블랙·미드나이트 슬랙스, 다크 데님.", ["#111214", "#1A1A2E", "#2A2A2A"]],
      glasses: ["건메탈·실버 메탈테, 블랙 뿔테, 다크 플럼 테.", ["#6B6F76", "#111214", "#3B1F5C"]],
      hair: ["블루 블랙·흑발, 다크 애쉬 브라운.", ["#0F1014", "#1E1F26", "#2E2A2A"]],
      combos: [
        ["데일리", "미드나이트 니트 + 블랙 팬츠 + 딥 버건디 코트.", [["니트", "#1A1A2E"], ["팬츠", "#111214"], ["코트", "#5B0E2D"]]],
        ["단정한 날", "쿨 그레이 셔츠 + 미드나이트 수트 + 딥 버건디 타이.", [["셔츠", "#C9C2D8"], ["수트", "#1A1A2E"], ["타이", "#5B0E2D"]]],
        ["주말 외출", "딥 에메랄드 맨투맨 + 다크 데님.", [["맨투맨", "#0B3D2E"], ["데님", "#2A2A2A"], ["가방", "#111214"]]]
      ]
    }
  };
  Object.keys(DAILY).forEach(function (k) { if (TONES[k]) TONES[k].daily = DAILY[k]; });


  var DRAPES = [
    { family: "spring", name: "살구빛",  hex: "#F6C9AE" },
    { family: "spring", name: "버터옐로", hex: "#EFD36E" },
    { family: "spring", name: "새싹그린", hex: "#9FD3A6" },
    { family: "summer", name: "파우더블루", hex: "#C7DBEA" },
    { family: "summer", name: "라벤더", hex: "#D3C2DE" },
    { family: "summer", name: "로즈핑크", hex: "#E7B9C6" },
    { family: "autumn", name: "카멜", hex: "#C08A55" },
    { family: "autumn", name: "올리브", hex: "#8A7A45" },
    { family: "autumn", name: "브릭", hex: "#97473A" },
    { family: "winter", name: "로열블루", hex: "#2B3A78" },
    { family: "winter", name: "마젠타", hex: "#B01B45" },
    { family: "winter", name: "에메랄드", hex: "#10665C" }
  ];

  /* --------------------------------------------------------------- quiz data */
  var QUESTIONS = [
    {
      q: "맨얼굴 피부톤은 어느 쪽에 가깝나요?",
      opts: [
        { t: "맑고 노란빛이 은은하게 돈다", v: [0.7, 0.78, 0.45] },
        { t: "분홍빛이 돌고 맑다", v: [-0.6, 0.7, 0.45] },
        { t: "노르스름한 베이지 톤이다", v: [0.6, 0.45, 0.4] },
        { t: "짙고 윤기가 있는 편이다", v: [-0.35, 0.22, 0.65] }
      ]
    },
    {
      q: "햇볕에 오래 있으면 어떻게 되나요?",
      opts: [
        { t: "붉게 익었다가 금방 원래대로 돌아온다", v: [-0.55, 0.65, 0.4] },
        { t: "금방 갈색으로 고르게 탄다", v: [0.55, 0.42, 0.45] },
        { t: "살짝 붉게 올라오고 잘 타지 않는다", v: [-0.35, 0.68, 0.35] },
        { t: "깊고 검게 탄다", v: [0.3, 0.2, 0.55] }
      ]
    },
    {
      q: "손목 안쪽 혈관 색은?",
      opts: [
        { t: "파랑·보라가 보인다", v: [-0.7, 0.6, 0.4] },
        { t: "초록·청록이 보인다", v: [0.7, 0.55, 0.5] },
        { t: "둘 다 섞여 보인다", v: [0, 0.55, 0.45] }
      ]
    },
    {
      q: "얼굴에 가장 잘 어울리는 주얼리는?",
      opts: [
        { t: "옐로 골드", v: [0.65, 0.55, 0.55] },
        { t: "실버·화이트 골드", v: [-0.65, 0.62, 0.45] },
        { t: "로즈골드", v: [-0.1, 0.62, 0.45] },
        { t: "둘 다 무난하다", v: [0, 0.58, 0.45] }
      ]
    },
    {
      q: "립이나 옷 색을 골랐을 때 가장 잘 받는 쪽은?",
      opts: [
        { t: "코랄·피치", v: [0.55, 0.68, 0.6] },
        { t: "로즈·핑크", v: [-0.5, 0.65, 0.45] },
        { t: "오렌지·브릭", v: [0.65, 0.35, 0.55] },
        { t: "버건디·체리", v: [-0.45, 0.25, 0.75] }
      ]
    },
    {
      q: "눈동자 색은?",
      opts: [
        { t: "밝은 갈색·헤이즐", v: [0.55, 0.62, 0.6] },
        { t: "짙은 흑갈색", v: [0.15, 0.32, 0.45] },
        { t: "검은빛·회갈색", v: [-0.55, 0.38, 0.5] },
        { t: "푸른빛·회색", v: [-0.75, 0.62, 0.4] }
      ]
    },
    {
      q: "지금 머리카락에 가까운 색은?",
      opts: [
        { t: "새까맣고 윤기가 난다", v: [-0.5, 0.2, 0.62] },
        { t: "갈색에 붉은기가 돈다", v: [0.55, 0.4, 0.55] },
        { t: "밝은 갈색·애쉬톤이다", v: [-0.35, 0.65, 0.25] },
        { t: "밝은 갈색·금발에 가깝다", v: [0.5, 0.85, 0.55] }
      ]
    },
    {
      q: "색을 얼굴 가까이에 올렸을 때, 가장 편한 쪽은?",
      opts: [
        { t: "선명한 원색", v: [-0.05, 0.5, 0.85] },
        { t: "연한 파스텔", v: [-0.1, 0.82, 0.3] },
        { t: "차분한 흙빛·회색", v: [0.15, 0.42, 0.15] },
        { t: "짙고 어두운 색", v: [-0.05, 0.18, 0.6] }
      ]
    }
  ];

  /* ------------------------------------------------------------------ state */
  var state = {
    photoLoaded: false,
    photoURL: "",
    sampleW: 0, sampleH: 0, pixels: null,
    points: { skin: { x: 50, y: 62 }, hair: { x: 50, y: 10 }, iris: { x: 41, y: 45 } },
    brush: 2.6,
    selected: "skin",
    photoColors: null,
    photoVec: null,
    quizAnswers: new Array(QUESTIONS.length).fill(-1),
    quizStep: 0,
    quizVec: null,
    result: null,
    vector: null,
    alias: "",
    faceBox: null,
    lmToken: 0,
    animToken: 0,
    drape: DRAPES[0],
    prevDrape: null,
    autoTimer: null,
    camera: { stream: null, facing: "user" }
  };

  /* -------------------------------------------------------------------- dom */
  var el = {
    tabPhoto: $("#tabPhoto"), tabQuiz: $("#tabQuiz"),
    panelPhoto: $("#panelPhoto"), panelQuiz: $("#panelQuiz"),
    stageEmpty: $("#stageEmpty"), stagePhoto: $("#stagePhoto"),
    photoFrame: $("#photoFrame"), photoImg: $("#photoImg"), loupe: $("#loupe"),
    photoSide: $("#photoSide"), photoCta: $("#photoCta"), photoTips: $("#photoTips"),
    valSkin: $("#valSkin"), valHair: $("#valHair"), valIris: $("#valIris"),
    labSkin: $("#labSkin"), labHair: $("#labHair"), labIris: $("#labIris"),
    sampleWarn: $("#sampleWarn"), brush: $("#brush"), brushOut: $("#brushOut"),
    autoNote: $("#autoNote"),
    fileAlbum: $("#fileAlbum"), fileCapture: $("#fileCapture"),
    result: $("#result"),
    rName: $("#rName"), rEn: $("#rEn"), rTag: $("#rTag"), rSource: $("#rSource"), rConf: $("#rConf"), rPick: $("#rPick"),
    rTraits: $("#rTraits"), rBest: $("#rBest"), rWorst: $("#rWorst"), rStyle: $("#rStyle"),
    rCombos: $("#rCombos"), rMakeup: $("#rMakeup"),
    gTemp: $("#gTemp"), gVal: $("#gVal"), gChroma: $("#gChroma"),
    gTempVal: $("#gTempVal"), gValVal: $("#gValVal"), gChromaVal: $("#gChromaVal"),
    map: $("#map"),
    cardCanvas: $("#cardCanvas"), cardAlias: $("#cardAlias"),
    drapeStage: $("#drapeStage"), drapeName: $("#drapeName"), drapeHex: $("#drapeHex"),
    drapePhoto: $("#drapePhoto"), drapeImg: $("#drapeImg"), drapeSilhouette: $("#drapeSilhouette"),
    drapeCompare: $("#drapeCompare"), cmpPrev: $("#cmpPrev"), cmpNow: $("#cmpNow"),
    cmpPrevName: $("#cmpPrevName"), cmpNowName: $("#cmpNowName"),
    drapeHint: $("#drapeHint"), drapeLegend: $("#drapeLegend"),
    swatchGroups: $("#swatchGroups"),
    toast: $("#toast"),
    cameraModal: $("#cameraModal"), camVideo: $("#camVideo"), camMsg: $("#camMsg"),
    camShoot: $("#camShoot"), camFlip: $("#camFlip")
  };

  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove("is-on"); }, ms || 2600);
  }

  /* --------------------------------------------------------------- tabs */
  function selectTab(which) {
    var isPhoto = which === "photo";
    el.tabPhoto.classList.toggle("is-active", isPhoto);
    el.tabQuiz.classList.toggle("is-active", !isPhoto);
    el.tabPhoto.setAttribute("aria-selected", isPhoto ? "true" : "false");
    el.tabQuiz.setAttribute("aria-selected", isPhoto ? "false" : "true");
    el.tabPhoto.tabIndex = isPhoto ? 0 : -1;
    el.tabQuiz.tabIndex = isPhoto ? -1 : 0;
    el.panelPhoto.hidden = !isPhoto;
    el.panelQuiz.hidden = isPhoto;
    el.panelPhoto.classList.toggle("is-active", isPhoto);
    el.panelQuiz.classList.toggle("is-active", !isPhoto);
  }
  el.tabPhoto.addEventListener("click", function () { selectTab("photo"); });
  el.tabQuiz.addEventListener("click", function () { selectTab("quiz"); });
  [el.tabPhoto, el.tabQuiz].forEach(function (b) {
    b.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var target = b === el.tabPhoto ? el.tabQuiz : el.tabPhoto;
        target.focus(); target.click();
      }
    });
  });

  /* ------------------------------------------------------------- photo load */
  function loadBitmap(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () {
        return createImageBitmap(file);
      });
    }
    return Promise.reject(new Error("no-bitmap"));
  }
  function loadImgEl(url) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error("decode")); };
      im.src = url;
    });
  }

  function handleFile(file) {
    if (!file) return Promise.resolve();
    if (!/^image\//.test(file.type || "")) { toast("이미지 파일만 올릴 수 있어요."); return Promise.resolve(); }
    toast("사진을 분석하고 있어요…", 1400);

    var objURL = "";
    var decode = loadBitmap(file).catch(function () {
      objURL = URL.createObjectURL(file);
      return loadImgEl(objURL);
    });

    return decode.then(function (src) {
      var sw = src.width, sh = src.height;
      var max = 1000;
      var scale = Math.min(1, max / Math.max(sw, sh));
      var w = Math.max(1, Math.round(sw * scale)), h = Math.max(1, Math.round(sh * scale));
      var canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(src, 0, 0, w, h);
      if (src.close) { try { src.close(); } catch (e) {} }
      if (objURL) { try { URL.revokeObjectURL(objURL); } catch (e) {} }

      state.sampleW = w; state.sampleH = h;
      var data = ctx.getImageData(0, 0, w, h);
      state.pixels = data.data;
      // 루페(확대경)용 원본을 한 번만 만들어 둡니다.
      sampleCanvas.width = w; sampleCanvas.height = h;
      sampleCtx.putImageData(data, 0, 0);
      state.photoLoaded = true;
      state.photoURL = canvas.toDataURL("image/jpeg", 0.92);

      el.photoImg.src = state.photoURL;
      el.drapeImg.src = state.photoURL;
      el.drapePhoto.hidden = false;
      el.drapeSilhouette.hidden = true;
      state.faceBox = null;
      renderMatchFace();

      el.stageEmpty.hidden = true;
      el.stagePhoto.hidden = false;
      el.photoSide.hidden = false;
      el.photoTips.hidden = true;
      el.photoCta.hidden = false;
      el.result.hidden = false;

      return new Promise(function (res) {
        if (el.photoImg.complete && el.photoImg.naturalWidth) res();
        else el.photoImg.onload = function () { res(); };
      }).then(function () {
        autoPlace();
        sampleAll();
        updateResult("photo");
        toast("분석 완료! 점을 끌어 미세 조정해 보세요.", 3000);
      });
    }).catch(function (err) {
      if (state.photoLoaded) {
        if (window.console && console.warn) console.warn("컬러랩: 결과 렌더링 오류", err);
        return;
      }
      toast("이 사진을 열 수 없어요. JPEG·PNG 사진으로 다시 시도해 주세요.", 3600);
    });
  }

  /* -------------------------------------------------------- camera capture */
  function stopCamera() {
    var s = state.camera.stream;
    if (s) { try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
    state.camera.stream = null;
    el.camVideo.srcObject = null;
  }
  function closeCamera() {
    stopCamera();
    el.cameraModal.hidden = true;
    el.camShoot.disabled = true;
    el.camMsg.hidden = true;
  }
  function cameraFallback(reason) {
    closeCamera();
    toast(reason || "카메라를 쓸 수 없어 앨범 선택으로 넘어갑니다.", 3200);
    setTimeout(function () { el.fileCapture.click(); }, 260);
  }
  function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.fileCapture.click();
      return;
    }
    el.cameraModal.hidden = false;
    el.camMsg.hidden = false;
    el.camMsg.textContent = "카메라를 준비하고 있어요…";
    el.camShoot.disabled = true;

    var constraints = {
      audio: false,
      video: { facingMode: state.camera.facing, width: { ideal: 1280 }, height: { ideal: 960 } }
    };
    navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
      state.camera.stream = stream;
      el.camVideo.classList.toggle("is-rear", state.camera.facing === "environment");
      el.camVideo.srcObject = stream;
      return el.camVideo.play().catch(function () {});
    }).then(function () {
      el.camMsg.hidden = true;
      el.camShoot.disabled = false;
    }).catch(function (err) {
      var name = err && err.name ? err.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") cameraFallback("카메라 권한이 꺼져 있어 앨범 선택으로 넘어갑니다.");
      else if (name === "NotFoundError" || name === "OverconstrainedError") cameraFallback("카메라를 찾지 못해 앨범 선택으로 넘어갑니다.");
      else cameraFallback("카메라를 열지 못해 앨범 선택으로 넘어갑니다.");
    });
  }
  function shoot() {
    var v = el.camVideo;
    if (!v || !v.videoWidth || !v.videoHeight) return;
    var canvas = document.createElement("canvas");
    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    var ctx = canvas.getContext("2d");
    if (state.camera.facing === "user") { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0);
    canvas.toBlob(function (blob) {
      closeCamera();
      if (!blob) { toast("촬영에 실패했어요. 다시 시도해 주세요."); return; }
      var f = new File([blob], "colorlab-selfie.jpg", { type: "image/jpeg" });
      handleFile(f);
    }, "image/jpeg", 0.94);
  }

  $("#btnCamera").addEventListener("click", openCamera);
  $("#heroCamera").addEventListener("click", openCamera);
  $("#btnAlbum").addEventListener("click", function () { el.fileAlbum.click(); });
  $("#heroAlbum").addEventListener("click", function () { el.fileAlbum.click(); });
  $("#btnChangePhoto").addEventListener("click", function () { el.fileAlbum.click(); });
  el.fileAlbum.addEventListener("change", function () { handleFile(this.files && this.files[0]); this.value = ""; });
  el.fileCapture.addEventListener("change", function () { handleFile(this.files && this.files[0]); this.value = ""; });
  el.camShoot.addEventListener("click", shoot);
  $("#camClose").addEventListener("click", closeCamera);
  $("#camFile").addEventListener("click", function () { closeCamera(); el.fileAlbum.click(); });
  el.camFlip.addEventListener("click", function () {
    state.camera.facing = state.camera.facing === "user" ? "environment" : "user";
    stopCamera();
    openCamera();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !el.cameraModal.hidden) closeCamera();
  });
  window.addEventListener("pagehide", stopCamera);

  /* -------------------------------------------------------------- markers */
  var markers = $$(".marker", el.photoFrame);
  function setPoint(kind, x, y, silent) {
    var p = state.points[kind];
    p.x = clamp(x, 0, 100); p.y = clamp(y, 0, 100);
    var m = markers.filter(function (mm) { return mm.dataset.kind === kind; })[0];
    if (m) { m.style.left = p.x + "%"; m.style.top = p.y + "%"; }
    if (!silent) { showLoupe(kind); }
  }
  function selectMarker(kind) {
    state.selected = kind;
    markers.forEach(function (m) { m.classList.toggle("is-active", m.dataset.kind === kind); });
  }
  function framePoint(clientX, clientY) {
    var r = el.photoFrame.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 };
  }
  markers.forEach(function (m) {
    var kind = m.dataset.kind;
    m.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      state.animToken++;
      selectMarker(kind);
      var dragging = true;
      var move = function (ev) {
        if (!dragging) return;
        var p = framePoint(ev.clientX, ev.clientY);
        setPoint(kind, p.x, p.y);
        scheduleSample();
      };
      var up = function () {
        dragging = false;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        hideLoupe();
        sampleAll(); updateResult(kind === "skin" ? "photo" : "photo");
      };
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      showLoupe(kind);
    });
    m.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 0.2 : 1;
      var p = state.points[kind];
      var dx = 0, dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;
      e.preventDefault();
      selectMarker(kind);
      setPoint(kind, p.x + dx, p.y + dy, true);
      sampleAll(); updateResult("photo");
    });
  });
  el.photoFrame.addEventListener("click", function (e) {
    if (e.target.closest(".marker")) return;
    var p = framePoint(e.clientX, e.clientY);
    setPoint(state.selected, p.x, p.y, true);
    sampleAll(); updateResult("photo");
  });
  selectMarker("skin");

  /* loupe */
  var sampleCanvas = document.createElement("canvas");
  var sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  function showLoupe(kind) {
    if (!state.photoLoaded) return;
    var c = el.loupe, ctx = c.getContext("2d");
    var p = state.points[kind];
    var cx = p.x / 100 * state.sampleW, cy = p.y / 100 * state.sampleH;
    var span = Math.max(14, state.brush / 100 * Math.min(state.sampleW, state.sampleH) * 4.2);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.beginPath(); ctx.arc(60, 60, 58, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(sampleCanvas, cx - span / 2, cy - span / 2, span, span, 0, 0, 120, 120);
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(60, 44); ctx.lineTo(60, 76); ctx.moveTo(44, 60); ctx.lineTo(76, 60); ctx.stroke();
    c.hidden = false;
  }
  function hideLoupe() { el.loupe.hidden = true; }
  function scheduleSample() {
    if (scheduleSample._t) return;
    scheduleSample._t = setTimeout(function () {
      scheduleSample._t = 0;
      sampleAll(); updateResult("photo");
    }, 40);
  }

  /* auto placement of the three points ---------------------------------------
     사진을 올리면 휴리스틱 배치를 먼저 보여 주고, MediaPipe 얼굴 랜드마크(478점)가
     준비되면 눈동자·볼·머리카락 지점을 정확한 좌표로 부드럽게 옮깁니다. */
  function autoPlace() {
    heuristicPlace();
    refineWithLandmarks();
  }

  function setAutoNote(text, ready) {
    var n = el.autoNote;
    if (!n) return;
    n.hidden = false;
    n.textContent = text;
    n.classList.toggle("is-ready", !!ready);
  }

  function heuristicPlace() {
    var w = state.sampleW, h = state.sampleH, data = state.pixels;
    if (!data) return;
    var step = Math.max(2, Math.round(Math.min(w, h) / 220));
    var skinX = 0, skinY = 0, skinN = 0, skinWsum = 0;
    var xs = [], ys = [];
    var minX = w, maxX = 0, minY = h, maxY = 0;
    var x, y, i;
    // 피부: 중앙 가중치를 준 살색 픽셀 무게중심 + 얼굴 영역 경계
    for (y = Math.round(h * 0.10); y < h * 0.92; y += step) {
      for (x = Math.round(w * 0.14); x < w * 0.86; x += step) {
        i = (y * w + x) * 4;
        var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 200) continue;
        var lum0 = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum0 < 95) continue; // 머리카락·눈썹 같은 어두운 픽셀 제외
        var cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        var cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (r > 60 && g > 30 && r > b && cb > 76 && cb < 133 && cr > 130 && cr < 186) {
          var wt = 1 / (1 + 1.8 * Math.pow((x - w * 0.5) / w * 2, 2) + 1.4 * Math.pow((y - h * 0.42) / h * 2, 2));
          skinX += x * wt; skinY += y * wt; skinWsum += wt; skinN++;
          xs.push(x); ys.push(y);
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    var cx, faceTop, faceW, faceH;
    if (skinN > 40 && skinWsum > 0) {
      cx = skinX / skinWsum;
      // 머리카락 경계의 흐린 픽셀을 피하려고 백분위 경계를 씁니다.
      xs.sort(function (a2, b2) { return a2 - b2; });
      ys.sort(function (a2, b2) { return a2 - b2; });
      var p = function (arr, q) { return arr[Math.max(0, Math.min(arr.length - 1, Math.round((arr.length - 1) * q)))]; };
      var qx0 = p(xs, 0.04), qx1 = p(xs, 0.96), qy0 = p(ys, 0.07), qy1 = p(ys, 0.93);
      faceTop = qy0;
      faceW = Math.max(40, qx1 - qx0);
      faceH = Math.max(60, Math.min(qy1 - qy0, faceW * 1.55));
    } else {
      cx = w * 0.5; faceTop = h * 0.32; faceW = w * 0.4; faceH = h * 0.45;
    }
    var skinPointY = faceTop + faceH * 0.55;
    setPoint("skin", clamp((cx - faceW * 0.26) / w * 100, 8, 92), skinPointY / h * 100, true);

    // 머리카락: 얼굴 위쪽의 어두운 픽셀 무게중심
    var topLimit = Math.max(h * 0.04, faceTop - faceH * 0.02);
    var hairX = 0, hairY = 0, hairN = 0;
    for (y = Math.round(h * 0.02); y < topLimit; y += step) {
      for (x = Math.round(w * 0.15); x < w * 0.85; x += step) {
        i = (y * w + x) * 4;
        var l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (l < 95) { hairX += x; hairY += y; hairN++; }
      }
    }
    if (hairN > 30) setPoint("hair", hairX / hairN / w * 100, hairY / hairN / h * 100, true);
    else setPoint("hair", cx / w * 100, clamp((faceTop - faceH * 0.08) / h * 100, 3, 40), true);

    // 눈동자: 얼굴 상단 띠에서 좌·우 눈 후보 중 주변이 가장 어두운 쪽
    var bandTop = faceTop + faceH * 0.34, bandBot = faceTop + faceH * 0.48;
    var cands = [cx - faceW * 0.19, cx + faceW * 0.19];
    var best = null;
    for (var k = 0; k < cands.length; k++) {
      var lx = Math.round(clamp(cands[k], 2, w - 3));
      var ly = Math.round(clamp((bandTop + bandBot) / 2, 2, h - 3));
      var rad = Math.max(2, Math.round(faceW * 0.10));
      var rstep = Math.max(1, Math.round(rad / 3));
      var bestL = 255, bx = lx, by = ly;
      for (var oy = -rad; oy <= rad; oy += rstep) {
        for (var ox = -rad; ox <= rad; ox += rstep) {
          var sx2 = Math.round(clamp(lx + ox, 1, w - 2)), sy2 = Math.round(clamp(ly + oy, 1, h - 2));
          var sum = 0;
          for (var dy2 = -1; dy2 <= 1; dy2++) {
            for (var dx2 = -1; dx2 <= 1; dx2++) {
              var ii = ((sy2 + dy2) * w + (sx2 + dx2)) * 4;
              sum += 0.299 * data[ii] + 0.587 * data[ii + 1] + 0.114 * data[ii + 2];
            }
          }
          var mean = sum / 9;
          if (mean < bestL) { bestL = mean; bx = sx2; by = sy2; }
        }
      }
      if (!best || bestL < best.L) best = { L: bestL, x: bx, y: by };
    }
    setPoint("iris", best.x / w * 100, best.y / h * 100, true);

    state.faceBox = {
      kind: "heuristic", w: w, h: h, cx: cx,
      chinX: cx, chinY: Math.min(h - 1, faceTop + faceH),
      faceW: faceW, faceH: faceH, topX: cx, topY: faceTop
    };
    state.autoDebug = { w: w, h: h, skinN: skinN, minX: minX, maxX: maxX, minY: minY, maxY: maxY,
      faceTop: faceTop, faceW: faceW, faceH: faceH, hairN: hairN, hairCX: hairN ? hairX / hairN : null, hairCY: hairN ? hairY / hairN : null };
    renderMatchFace();
  }

  /* ------------------------------------------------- face landmarks (MediaPipe) */
  var MP_LM = {
    module: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs",
    wasm: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
    model: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    promise: null,
    inst: null,
    status: "idle",
    note: "",
    error: ""
  };

  // MediaPipe 내부 라이브러리 로그(INFO/W 티어)만 잠시 걸러 냅니다. 앱 오류는 그대로 보입니다.
  function mpQuiet(fn) {
    var orig = console.error;
    var quiet = /^([IWE]\d{4}\s|INFO:|WARNING:|ERROR:|Graph |Created TensorFlow)/;
    console.error = function () {
      if (quiet.test(String(arguments[0] || ""))) return;
      return orig.apply(console, arguments);
    };
    var out;
    try { out = fn(); } catch (e) { console.error = orig; throw e; }
    return Promise.resolve(out).then(function (v) { console.error = orig; return v; },
      function (e) { console.error = orig; throw e; });
  }

  function loadFaceLandmarker() {
    if (MP_LM.promise) return MP_LM.promise;
    MP_LM.status = "loading";
    MP_LM.promise = import(MP_LM.module).then(function (vision) {
      if (!vision || !vision.FilesetResolver || !vision.FaceLandmarker) throw new Error("vision bundle unavailable");
      return vision.FilesetResolver.forVisionTasks(MP_LM.wasm).then(function (fileset) {
        var opts = function (delegate) {
          return {
            baseOptions: { modelAssetPath: MP_LM.model, delegate: delegate },
            runningMode: "IMAGE",
            numFaces: 1,
            minFaceDetectionConfidence: 0.4,
            minFacePresenceConfidence: 0.4
          };
        };
        return mpQuiet(function () { return vision.FaceLandmarker.createFromOptions(fileset, opts("GPU")); })
          .catch(function () {
            return mpQuiet(function () { return vision.FaceLandmarker.createFromOptions(fileset, opts("CPU")); });
          });
      });
    }).then(function (lm) {
      MP_LM.inst = lm;
      MP_LM.status = "ready";
      return lm;
    }).catch(function (err) {
      MP_LM.status = "failed";
      MP_LM.error = String((err && err.message) || err);
      if (window.console && console.warn) console.warn("컬러랩: 얼굴 인식 도우미를 불러오지 못해 기본 배치로 동작합니다.");
      return null;
    });
    return MP_LM.promise;
  }

  function refineWithLandmarks() {
    if (!state.photoLoaded || !sampleCanvas.width) return;
    var token = ++state.lmToken;
    MP_LM.note = "working";
    setAutoNote("얼굴을 찾아 점을 맞추는 중이에요…", false);
    loadFaceLandmarker().then(function (lm) {
      if (token !== state.lmToken) return null;
      if (!lm) {
        MP_LM.note = "unavailable";
        setAutoNote("얼굴 인식 도우미를 못 불러와 기본 위치로 맞췄어요. 점을 직접 옮겨 주세요.", false);
        return null;
      }
      return mpQuiet(function () { return lm.detect(sampleCanvas); });
    }).then(function (res) {
      if (!res || token !== state.lmToken) return;
      var faces = res.faceLandmarks || [];
      if (!faces.length) {
        MP_LM.note = "noface";
        setAutoNote("얼굴을 찾지 못해 기본 위치로 맞췄어요. 점을 직접 옮겨 주세요.", false);
        return;
      }
      applyLandmarks(faces[0]);
    }).catch(function (err) {
      MP_LM.note = "error";
      MP_LM.error = String((err && err.message) || err);
      setAutoNote("얼굴 인식이 지연돼 기본 위치로 맞췄어요. 점을 직접 옮겨 주세요.", false);
    });
  }

  function localLum(cx, cy, rad) {
    var w = state.sampleW, h = state.sampleH, d = state.pixels;
    if (!d) return 128;
    var vals = [], step = Math.max(1, Math.round(rad / 3));
    for (var y = Math.round(cy - rad); y <= cy + rad; y += step) {
      for (var x = Math.round(cx - rad); x <= cx + rad; x += step) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        var i = (y * w + x) * 4;
        vals.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      }
    }
    return vals.length ? median(vals) : 128;
  }

  // 이마(10)에서 턱(152)의 반대 방향으로 얼굴 높이의 0.16~0.28배 올라간 뒤,
  // 그 주변에서 머리카락처럼 어두운 픽셀의 무게중심을 찾습니다.
  function hairAboveForehead(top, chin, faceW, faceH) {
    var w = state.sampleW, h = state.sampleH, d = state.pixels;
    var ux = top.x - chin.x, uy = top.y - chin.y;
    var len = Math.max(1, Math.hypot(ux, uy));
    ux /= len; uy /= len;
    var base = { x: top.x + ux * faceH * 0.21, y: top.y + uy * faceH * 0.21 };
    if (!d) return base;
    var skinL = localLum(top.x + ux * faceH * 0.07, top.y + uy * faceH * 0.07, Math.max(3, faceW * 0.11));
    var limit = skinL * 0.68;
    var rx = Math.max(6, faceW * 0.44), ry = Math.max(5, faceH * 0.22);
    var step = Math.max(1, Math.round(Math.min(faceW, faceH) / 90));
    var sx = 0, sy = 0, sw = 0, n = 0;
    for (var y = Math.round(base.y - ry); y <= base.y + ry; y += step) {
      for (var x = Math.round(base.x - rx); x <= base.x + rx; x += step) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        var nx = (x - base.x) / rx, ny = (y - base.y) / ry;
        var dist = nx * nx + ny * ny;
        if (dist > 1) continue;
        var i = (y * w + x) * 4;
        if (d[i + 3] < 200) continue;
        var L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        var wgt = clamp((limit - L) / Math.max(14, limit), 0, 1);
        wgt = wgt * wgt * (1 - dist * 0.65);
        if (wgt <= 0.02) continue;
        sx += x * wgt; sy += y * wgt; sw += wgt; n++;
      }
    }
    if (sw > 0.8 && n > 8) {
      var px = sx / sw, py = sy / sw;
      var proj = (px - top.x) * ux + (py - top.y) * uy;
      if (proj > faceH * 0.06 && proj < faceH * 0.46) return { x: px, y: py };
    }
    return base;
  }

  function applyLandmarks(f) {
    var w = state.sampleW, h = state.sampleH;
    var pt = function (i) { return { x: f[i].x * w, y: f[i].y * h }; };
    var top = pt(10), chin = pt(152), lEdge = pt(234), rEdge = pt(454);
    var faceW = Math.max(16, Math.hypot(rEdge.x - lEdge.x, rEdge.y - lEdge.y));
    var faceH = Math.max(24, Math.hypot(top.x - chin.x, top.y - chin.y));

    // 눈동자: 좌·우 홍채(468·473) 중 빛이 더 잘 드는 쪽
    var eyes = [pt(468), pt(473)];
    var eyeLum = [localLum(eyes[0].x, eyes[0].y, Math.max(2, faceW * 0.035)),
      localLum(eyes[1].x, eyes[1].y, Math.max(2, faceW * 0.035))];
    var iris = eyeLum[0] >= eyeLum[1] ? eyes[0] : eyes[1];

    // 피부: 볼(118·347) 중 그늘지지 않은 쪽
    var cheeks = [pt(118), pt(347)];
    var cheekLum = [localLum(cheeks[0].x, cheeks[0].y, Math.max(3, faceW * 0.055)),
      localLum(cheeks[1].x, cheeks[1].y, Math.max(3, faceW * 0.055))];
    var skin = cheekLum[0] >= cheekLum[1] ? cheeks[0] : cheeks[1];

    var hair = hairAboveForehead(top, chin, faceW, faceH);

    state.faceBox = {
      kind: "landmark", w: w, h: h,
      cx: (lEdge.x + rEdge.x) / 2, chinX: chin.x, chinY: chin.y,
      faceW: faceW, faceH: faceH, topX: top.x, topY: top.y
    };
    MP_LM.note = "ok";
    MP_LM.geo = { faceW: Math.round(faceW), faceH: Math.round(faceH), eyesLit: eyeLum.map(Math.round) };

    animatePoints({
      skin: { x: skin.x / w * 100, y: skin.y / h * 100 },
      hair: { x: hair.x / w * 100, y: hair.y / h * 100 },
      iris: { x: iris.x / w * 100, y: iris.y / h * 100 }
    });

    setAutoNote("얼굴을 찾아 눈동자·볼·머리카락 위치를 자동으로 맞췄어요. 필요하면 점을 끌어 보세요.", true);
    showTryonBadge();
    renderMatchFace();
  }

  function animatePoints(target) {
    var token = ++state.animToken;
    var keys = ["skin", "hair", "iris"];
    var from = {};
    keys.forEach(function (k) { from[k] = { x: state.points[k].x, y: state.points[k].y }; });
    var t0 = performance.now(), dur = 430;
    if (el.photoFrame) el.photoFrame.classList.add("is-settling");
    function step(now) {
      if (token !== state.animToken) {
        if (el.photoFrame) el.photoFrame.classList.remove("is-settling");
        return;
      }
      var t = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - t, 3);
      keys.forEach(function (k) {
        setPoint(k, from[k].x + (target[k].x - from[k].x) * e, from[k].y + (target[k].y - from[k].y) * e, true);
      });
      scheduleSample();
      if (t < 1) requestAnimationFrame(step);
      else {
        if (el.photoFrame) el.photoFrame.classList.remove("is-settling");
        sampleAll();
        updateResult("photo");
        renderMatchFace();
      }
    }
    requestAnimationFrame(step);
  }

  /* --------------------------------------------------------------- sampling */
  function median(arr) {
    if (!arr.length) return 0;
    var a = arr.slice().sort(function (p, q) { return p - q; });
    var m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function sampleAt(kind) {
    if (!state.pixels) return null;
    var w = state.sampleW, h = state.sampleH, data = state.pixels;
    var p = state.points[kind];
    var cx = p.x / 100 * w, cy = p.y / 100 * h;
    var rad = Math.max(3, state.brush / 100 * Math.min(w, h));
    var stride = Math.max(1, Math.round(rad / 10));
    var rs = [], gs = [], bs = [];
    var lim = rad * rad;
    for (var dy = -rad; dy <= rad; dy += stride) {
      for (var dx = -rad; dx <= rad; dx += stride) {
        if (dx * dx + dy * dy > lim) continue;
        var x = Math.round(cx + dx), y = Math.round(cy + dy);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        var i = (y * w + x) * 4;
        if (data[i + 3] < 200) continue;
        rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]);
      }
    }
    if (!rs.length) return null;
    var r = Math.round(median(rs)), g = Math.round(median(gs)), b = Math.round(median(bs));
    var lab = rgbToLab(r, g, b);
    return { r: r, g: g, b: b, hex: toHex(r, g, b), L: lab.L, a: lab.a, bLab: lab.b, C: lab.C, H: lab.H };
  }
  function sampleAll() {
    if (!state.photoLoaded) return;
    var skin = sampleAt("skin"), hair = sampleAt("hair"), iris = sampleAt("iris");
    state.photoColors = { skin: skin, hair: hair, iris: iris };
    if (skin) {
      el.valSkin.textContent = skin.hex;
      el.labSkin.textContent = "L " + Math.round(skin.L) + " · C " + Math.round(skin.C);
    }
    if (hair) {
      el.valHair.textContent = hair.hex;
      el.labHair.textContent = "L " + Math.round(hair.L) + " · C " + Math.round(hair.C);
    }
    if (iris) {
      el.valIris.textContent = iris.hex;
      el.labIris.textContent = "L " + Math.round(iris.L) + " · C " + Math.round(iris.C);
    }
    var bad = !skin || skin.L < 24 || skin.L > 96 || skin.C < 3.5;
    el.sampleWarn.hidden = !bad;
    return { skin: skin, hair: hair, iris: iris, bad: bad };
  }

  /* -------------------------------------------------------------- vectors */
  function photoVector(colors) {
    if (!colors || !colors.skin) return null;
    var s = colors.skin, h = colors.hair || s, e = colors.iris || s;
    var tSkin = clamp((s.H - 45) / 15, -1, 1);
    var tHair = clamp((h.bLab - 6) / 12, -1, 1);
    var tIris = clamp((e.bLab + e.a - 4) / 20, -1, 1);
    var temp = clamp(0.55 * tSkin + 0.25 * tHair + 0.20 * tIris, -1, 1);

    var value = 0.5 * clamp((s.L - 45) / 42, 0, 1)
      + 0.32 * clamp((h.L - 8) / 42, 0, 1)
      + 0.18 * clamp((e.L - 12) / 34, 0, 1);

    var chroma = 0.4 * clamp((s.C - 0.20 * s.L) / 20, 0, 1)
      + 0.3 * clamp((h.C - 4) / 30, 0, 1)
      + 0.3 * clamp((e.C - 6) / 26, 0, 1);

    return { t: temp, v: clamp(value, 0, 1), c: clamp(chroma, 0, 1) };
  }

  function quizVector() {
    var ans = state.quizAnswers;
    var sums = { t: 0, v: 0, c: 0 }, counts = { t: 0, v: 0, c: 0 };
    ans.forEach(function (idx, qi) {
      if (idx < 0) return;
      var o = QUESTIONS[qi].opts[idx].v;
      sums.t += o[0]; counts.t++;
      sums.v += o[1]; counts.v++;
      sums.c += o[2]; counts.c++;
    });
    if (!counts.t) return null;
    return {
      t: clamp(sums.t / counts.t, -1, 1),
      v: clamp(sums.v / counts.v, 0, 1),
      c: clamp(sums.c / counts.c, 0, 1),
      answered: ans.filter(function (a) { return a >= 0; }).length
    };
  }

  function blendVector() {
    var p = state.photoVec, q = state.quizVec;
    if (p && q) return { t: 0.64 * p.t + 0.36 * q.t, v: 0.64 * p.v + 0.36 * q.v, c: 0.64 * p.c + 0.36 * q.c, source: "photo+quiz" };
    if (p) return { t: p.t, v: p.v, c: p.c, source: "photo" };
    if (q) return { t: q.t, v: q.v, c: q.c, source: "quiz" };
    return null;
  }

  function resolveTone(x) {
    var t = x.t, v = x.v, c = x.c, key;
    if (t >= 0) {
      if (v <= 0.30) key = "autumn_deep";
      else if (v >= 0.64) key = c >= 0.62 ? "spring_bright" : "spring_light";
      else if (c <= 0.40) key = "autumn_muted";
      else if (c >= 0.70) key = "spring_bright";
      else if (v < 0.50) key = "autumn_true";
      else key = "spring_true";
    } else {
      if (v <= 0.30) key = "winter_deep";
      else if (v >= 0.68) key = c >= 0.62 ? "winter_bright" : "summer_light";
      else if (c <= 0.38) key = "summer_muted";
      else if (c >= 0.65) key = "winter_bright";
      else if (v <= 0.48) key = "winter_true";
      else key = "summer_true";
    }
    // 신뢰 참고치: 온도가 뚜렷할수록, 결정 경계에서 멀수록 높게
    var vTh = [0.30, 0.48, 0.50, 0.64, 0.68];
    var cTh = [0.38, 0.40, 0.62, 0.65, 0.70];
    var marginV = Math.min.apply(null, vTh.map(function (x2) { return Math.abs(v - x2); }));
    var marginC = Math.min.apply(null, cTh.map(function (x2) { return Math.abs(c - x2); }));
    var conf = 66 + 16 * Math.min(1, Math.abs(t) / 0.5)
      + 9 * Math.min(1, marginV / 0.12)
      + 6 * Math.min(1, marginC / 0.12);
    if (state.photoColors && state.photoColors.skin) {
      var s = state.photoColors.skin;
      if (s.L < 24 || s.L > 96 || s.C < 3.5) conf -= 14;
    }
    return { key: key, tone: TONES[key], conf: clamp(Math.round(conf), 55, 94) };
  }

  /* ---------------------------------------------------------------- result */
  function updateResult(source) {
    if (state.photoLoaded) {
      state.photoColors = state.photoColors || null;
      state.photoVec = photoVector(state.photoColors);
    } else {
      state.photoVec = null;
    }
    state.quizVec = quizVector();
    var vec = blendVector();
    if (!vec) return;
    state.vector = vec;
    var res = resolveTone(vec);
    state.result = res;
    renderResult(vec, res);
  }

  function setGauge(node, valEl, value, labelLow, labelHigh) {
    var pct = clamp(value, 0, 1) * 100;
    node.style.left = pct + "%";
    valEl.textContent = Math.round(pct);
  }

  function renderResult(vec, res) {
    var tone = res.tone;
    if (!el.result.hidden) { /* already visible */ } else { el.result.hidden = false; }
    el.rName.textContent = tone.name;
    el.rEn.textContent = tone.en;
    el.rTag.textContent = tone.tagline;
    el.rConf.textContent = "참고 신뢰도 약 " + res.conf + "%";
    el.rSource.textContent = vec.source === "photo" ? "사진 분석"
      : vec.source === "quiz" ? "질문 진단" : "사진 64% + 질문 36%";
    el.rPick.hidden = vec.source === "quiz";
    el.rPick.textContent = vec.source === "quiz" ? "" : "샘플 점을 끌면 결과가 바로 바뀝니다";

    setGauge(el.gTemp, el.gTempVal, (vec.t + 1) / 2);
    setGauge(el.gVal, el.gValVal, vec.v);
    setGauge(el.gChroma, el.gChromaVal, vec.c);

    el.rTraits.innerHTML = tone.traits.map(function (s) { return "<li>" + s + "</li>"; }).join("");

    el.rBest.innerHTML = tone.best.map(function (c) {
      var ink = readableInk(c.hex);
      return '<button type="button" class="swatch" style="--c:' + c.hex + ';--tc:' + ink + '" data-hex="' + c.hex + '" aria-label="' + c.n + " " + c.hex + ' 복사">' +
        '<span class="sw-name">' + c.n + '</span><span class="sw-hex">' + c.hex + "</span></button>";
    }).join("");

    el.rWorst.innerHTML = tone.worst.map(function (c) {
      var ink = readableInk(c.hex);
      return '<button type="button" class="swatch" style="--c:' + c.hex + ';--tc:' + ink + '" data-hex="' + c.hex + '" aria-label="' + c.n + " " + c.hex + ' 복사">' +
        '<span class="sw-name">' + c.n + '</span><span class="sw-hex">' + c.hex + "</span></button>";
    }).join("");

    var icons = {
      top: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8.6 4 4 6.6 2.8 11l2.6.9v7.6h13.2v-7.6l2.6-.9L20 6.6 15.4 4 12 6.4 8.6 4Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      outer: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 3.5 5 5.5 3.5 11l2.3.9v8.6h12.4v-8.6l2.3-.9L19 5.5l-4-2-2.9 1.7L9 3.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 5.2v15" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".45"/></svg>',
      knit: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v3.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M5 8.4c2 1 4.4 1.5 7 1.5s5-.5 7-1.5L17.6 20H6.4L5 8.4Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      pants: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 3h12l-.8 8.6L16 21h-3l-1-7-1 7H8L6.8 11.6 6 3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      glasses: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="7" cy="14" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17" cy="14" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.6 13.4c1.8-1 2.6-1 4.4 0M3.4 12.4 5 6h2.4M20.6 12.4 19 6h-2.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
      hair: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4.5 20c0-6 2-13 7.5-13s7.5 7 7.5 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8 20c0-4 1-8 4-8s4 4 4 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".55"/></svg>'
    };
    var names = { top: "상의 · 티셔츠", outer: "아우터 · 코트", knit: "셔츠 · 니트", pants: "팬츠 · 하의", glasses: "안경테", hair: "헤어 컬러" };
    var daily = tone.daily;
    el.rStyle.innerHTML = ["top", "outer", "knit", "pants", "glasses", "hair"].map(function (k) {
      var item = daily[k];
      return '<article class="style-card"><div class="style-icon">' + icons[k] + "</div><h5>" + names[k] + "</h5><p>" + item[0] + "</p>" +
        '<div class="mini-chips" aria-hidden="true">' + item[1].map(function (h) { return '<i style="--c:' + h + '"></i>'; }).join("") + "</div></article>";
    }).join("");

    el.rCombos.innerHTML = daily.combos.map(function (c, i) {
      return '<article class="combo-card"><div class="combo-top"><h5>' + c[0] + '</h5><span>0' + (i + 1) + "</span></div>" +
        '<div class="combo-bars">' + c[2].map(function (it) {
          return '<div class="combo-bar"><i style="--c:' + it[1] + '"></i><b>' + it[0] + "</b><em>" + it[1] + "</em></div>";
        }).join("") + '</div><p class="combo-note">' + c[1] + "</p></article>";
    }).join("");

    if (el.rMakeup) {
      el.rMakeup.innerHTML = "<b>메이크업을 한다면</b> " + tone.style.makeup.text + ' <span class="mini-chips" aria-hidden="true">' +
        tone.style.makeup.chips.map(function (h) { return '<i style="--c:' + h + '"></i>'; }).join("") + "</span>";
    }

    renderMap(vec, tone);
    scheduleCard();
    updateDrapeFlags();
    renderQuickPalette();
    if (!matchState.touched) matchState.hex = tone.best[0].hex;
    updateMatcher(true);
  }

  var cardTimer = 0;
  function scheduleCard() {
    clearTimeout(cardTimer);
    cardTimer = setTimeout(drawCard, 130);
  }

  function renderMap(vec, tone) {
    var W = 420, H = 330, x0 = 52, x1 = W - 24, y0 = 18, y1 = H - 44;
    var px = x0 + (vec.t + 1) / 2 * (x1 - x0);
    var py = y1 - vec.v * (y1 - y0);
    var dot = function (k, rr, cls) {
      var tn = TONES[k];
      var cx = x0 + (tn.t + 1) / 2 * (x1 - x0), cy = y1 - tn.v * (y1 - y0);
      return '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr + '" class="' + cls + '"/>';
    };
    var keys = Object.keys(TONES);
    var svg = "";
    svg += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) / 2 + '" height="' + (y1 - y0) / 2 + '" fill="#e9eef3"/>';
    svg += '<rect x="' + (x0 + (x1 - x0) / 2) + '" y="' + y0 + '" width="' + (x1 - x0) / 2 + '" height="' + (y1 - y0) / 2 + '" fill="#f7ecdf"/>';
    svg += '<rect x="' + x0 + '" y="' + (y0 + (y1 - y0) / 2) + '" width="' + (x1 - x0) / 2 + '" height="' + (y1 - y0) / 2 + '" fill="#e3e8ee"/>';
    svg += '<rect x="' + (x0 + (x1 - x0) / 2) + '" y="' + (y0 + (y1 - y0) / 2) + '" width="' + (x1 - x0) / 2 + '" height="' + (y1 - y0) / 2 + '" fill="#f2e7d8"/>';
    svg += '<g stroke="#c9c0ad" stroke-width="1" opacity=".7"><path d="M' + (x0 + (x1 - x0) / 2) + ' ' + y0 + 'V' + y1 + '"/><path d="M' + x0 + ' ' + (y0 + (y1 - y0) / 2) + 'H' + x1 + '"/></g>';
    svg += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="none" stroke="#cfc4ae"/>';
    var qx1 = x0 + (x1 - x0) * 0.25, qx2 = x0 + (x1 - x0) * 0.75;
    var qy1 = y0 + (y1 - y0) * 0.22, qy2 = y0 + (y1 - y0) * 0.78;
    svg += '<g font-family="Noto Serif CJK KR,serif" font-size="13" fill="#8d8578" opacity=".5" text-anchor="middle">' +
      '<text x="' + qx1 + '" y="' + qy1 + '">여름 쿨</text>' +
      '<text x="' + qx2 + '" y="' + qy1 + '">봄 웜</text>' +
      '<text x="' + qx1 + '" y="' + qy2 + '">겨울 쿨</text>' +
      '<text x="' + qx2 + '" y="' + qy2 + '">가을 웜</text></g>';
    svg += '<g font-family="Noto Sans KR,sans-serif" font-size="9" letter-spacing="1.4" fill="#9c9384">' +
      '<text x="' + (x0 + (x1 - x0) / 2) + '" y="' + (H - 13) + '" text-anchor="middle">← 쿨 COOL · 온도 · WARM 웜 →</text>' +
  '</g>';
    // family chips in quadrants corners are ambiguous; draw tone dots
    svg += '<g fill="#a89e8c" opacity=".75">' + keys.filter(function (k) { return k !== resKeyOf(tone); }).map(function (k) { return dot(k, 3.2, "map-dot"); }).join("") + "</g>";
    svg += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="16" fill="none" stroke="#c25f45" stroke-width="1" opacity=".35"/>';
    svg += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="9" fill="#c25f45" stroke="#fffdf7" stroke-width="2.5"/>';
    svg += '<g transform="translate(' + Math.min(px + 14, x1 - 78) + ',' + Math.max(py - 26, y0 + 4) + ')">' +
      '<rect x="0" y="0" width="74" height="21" rx="6" fill="#23262b"/>' +
      '<text x="37" y="14.5" text-anchor="middle" font-family="Noto Sans KR,sans-serif" font-size="10.5" font-weight="700" fill="#fbf7ec">' + tone.name + "</text></g>";
    el.map.innerHTML = svg;
    el.map.setAttribute("aria-label", tone.name + " 위치: 온도 " + Math.round((vec.t + 1) / 2 * 100) + ", 명도 " + Math.round(vec.v * 100) + ", 채도 " + Math.round(vec.c * 100));
  }
  function resKeyOf(tone) {
    for (var k in TONES) if (TONES[k] === tone) return k;
    return "";
  }

  /* ----------------------------------------------------------- palette copy */
  function copyHex(hex, btn) {
    var done = function () {
      toast(hex + " 복사했어요");
      if (btn) {
        btn.classList.add("is-copied");
        setTimeout(function () { btn.classList.remove("is-copied"); }, 1200);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hex).then(done).catch(function () { fallbackCopy(hex, done); });
    } else fallbackCopy(hex, done);
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
      done();
    } catch (e) { toast("복사가 막혀 있어요. " + text); }
  }
  el.rBest.addEventListener("click", function (e) {
    var b = e.target.closest(".swatch"); if (b) copyHex(b.dataset.hex, b);
  });
  el.rWorst.addEventListener("click", function (e) {
    var b = e.target.closest(".swatch"); if (b) copyHex(b.dataset.hex, b);
  });

  /* ------------------------------------------------------------------- quiz */
  function renderQuiz() {
    var qi = state.quizStep, q = QUESTIONS[qi];
    $("#quizStep").textContent = String(qi + 1);
    el.panelQuiz.querySelector(".quiz-count").lastChild.nodeValue = " / " + QUESTIONS.length;
    $("#quizBar").style.width = ((qi + 1) / QUESTIONS.length * 100) + "%";
    $("#quizQ").textContent = q.q;
    el.panelQuiz.querySelector("#quizOpts").innerHTML = q.opts.map(function (o, oi) {
      var picked = state.quizAnswers[qi] === oi;
      return '<button type="button" class="quiz-opt' + (picked ? " is-picked" : "") + '" data-oi="' + oi + '" aria-pressed="' + (picked ? "true" : "false") + '">' +
        '<span class="q-letter">' + "ABCD"[oi] + "</span><span>" + o.t + "</span></button>";
    }).join("");
    $("#quizBack").disabled = qi === 0;
  }
  $("#quizOpts").addEventListener("click", function (e) {
    var b = e.target.closest(".quiz-opt"); if (!b) return;
    var oi = +b.dataset.oi, qi = state.quizStep;
    state.quizAnswers[qi] = oi;
    if (qi < QUESTIONS.length - 1) {
      state.quizStep = qi + 1;
      renderQuiz();
    } else {
      renderQuiz();
      state.quizVec = quizVector();
      updateResult("quiz");
      toast("질문 진단 완료! 결과를 확인해 보세요.", 2800);
      if (el.result.hidden === false) el.result.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  $("#quizBack").addEventListener("click", function () {
    if (state.quizStep > 0) { state.quizStep--; renderQuiz(); }
  });
  $("#quizReset").addEventListener("click", function () {
    state.quizAnswers = new Array(QUESTIONS.length).fill(-1);
    state.quizStep = 0;
    renderQuiz();
    state.quizVec = null;
    if (state.photoLoaded) updateResult("photo");
    else if (state.result) { state.result = null; el.result.hidden = true; }
    toast("질문을 처음부터 다시 시작합니다.");
  });
  renderQuiz();

  /* ------------------------------------------------------------------ drape */
  function applyDrape(d, animate) {
    if (!d) return;
    if (state.drape && state.drape.hex !== d.hex) state.prevDrape = state.drape;
    state.drape = d;
    el.drapeStage.style.setProperty("--drape", d.hex);
    el.drapeName.textContent = d.name;
    el.drapeHex.textContent = d.hex;
    $$(".drape-swatch", el.swatchGroups).forEach(function (b) {
      b.classList.toggle("is-on", b.dataset.hex === d.hex);
    });
    if (state.prevDrape && state.prevDrape.hex !== d.hex) {
      el.drapeCompare.hidden = false;
      el.cmpPrev.style.setProperty("--c", state.prevDrape.hex);
      el.cmpNow.style.setProperty("--c", d.hex);
      el.cmpPrevName.textContent = state.prevDrape.name;
      el.cmpNowName.textContent = d.name;
    }
  }
  function renderDrapes() {
    var families = [
      { key: "spring", label: "봄 웜" },
      { key: "summer", label: "여름 쿨" },
      { key: "autumn", label: "가을 웜" },
      { key: "winter", label: "겨울 쿨" }
    ];
    el.swatchGroups.innerHTML = families.map(function (f) {
      var items = DRAPES.filter(function (d) { return d.family === f.key; });
      return '<div class="swatch-group"><div class="group-head"><b>' + f.label + '</b><span>' + items.length + ' COLORS</span></div><div class="group-row">' +
        items.map(function (d) {
          return '<button type="button" class="drape-swatch" data-hex="' + d.hex + '" data-family="' + d.family + '" style="--c:' + d.hex + ';--tc:' + readableInk(d.hex) + '" aria-label="' + d.name + " " + d.hex + ' 드레이프">' +
            '<span class="ds-name">' + d.name + '</span><span class="ds-hex">' + d.hex + '</span></button>';
        }).join("") + "</div></div>";
    }).join("");
    $$(".drape-swatch", el.swatchGroups).forEach(function (b) {
      b.addEventListener("click", function () {
        stopAutoDrape();
        var d = DRAPES.filter(function (x) { return x.hex === b.dataset.hex; })[0];
        applyDrape(d);
      });
    });
  }
  function updateDrapeFlags() {
    if (!state.result) return;
    var tone = state.result.tone;
    $$(".drape-swatch", el.swatchGroups).forEach(function (b) {
      var old = b.querySelector(".ds-flag");
      if (old) old.remove();
      var fam = b.dataset.family;
      var isBest = fam === tone.family;
      var isWorst = b.dataset.hex === tone.drapeWorst;
      var flag = null;
      if (isBest) { flag = document.createElement("span"); flag.className = "ds-flag"; flag.textContent = "추천"; }
      else if (isWorst) { flag = document.createElement("span"); flag.className = "ds-flag is-worst"; flag.textContent = "주의"; }
      if (flag) b.appendChild(flag);
      b.setAttribute("aria-label", b.querySelector(".ds-name").textContent + " " + b.dataset.hex + (isBest ? " 추천" : isWorst ? " 피하면 좋은 색" : "") + " 드레이프");
    });
    el.drapeLegend.hidden = false;
  }
  function stopAutoDrape() {
    if (state.autoTimer) { clearInterval(state.autoTimer); state.autoTimer = null; }
    var b = $("#btnAutoDrape");
    b.textContent = "12색 자동 비교";
    b.classList.remove("is-playing");
  }
  $("#btnAutoDrape").addEventListener("click", function () {
    if (state.autoTimer) { stopAutoDrape(); return; }
    var i = Math.max(0, DRAPES.findIndex(function (d) { return d.hex === state.drape.hex; }));
    var btn = this;
    btn.textContent = "멈추기";
    state.autoTimer = setInterval(function () {
      i = (i + 1) % DRAPES.length;
      applyDrape(DRAPES[i]);
    }, 850);
  });
  $("#btnResetDrape").addEventListener("click", function () {
    stopAutoDrape();
    applyDrape(DRAPES[0]);
    state.prevDrape = null;
    el.drapeCompare.hidden = true;
  });
  renderDrapes();
  applyDrape(DRAPES[0]);

  /* ------------------------------------------------------------- share card */
  function wrapText(ctx, text, maxW, maxLines) {
    var words = String(text).split(" ");
    var lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(test).width <= maxW) cur = test;
      else {
        if (cur) lines.push(cur);
        cur = words[i];
        if (lines.length === maxLines - 1) {
          // fit the remainder into the last line, trimming if needed
          var rest = words.slice(i).join(" ");
          while (ctx.measureText(rest).width > maxW && rest.length > 4) rest = rest.slice(0, -2) + "…";
          lines.push(rest);
          return lines;
        }
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawCard() {
    var cv = el.cardCanvas;
    var ctx = cv.getContext("2d");
    if (!ctx || !state.result) return;
    var tone = state.result.tone, vec = state.vector || { t: 0, v: 0, c: 0 };
    var W = 1080, H = 1350;
    ctx.clearRect(0, 0, W, H);

    // background
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#FBF7ED"); g.addColorStop(1, "#F2EADA");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // faint rings
    ctx.strokeStyle = "rgba(120,110,90,.10)"; ctx.lineWidth = 1;
    for (var r = 210; r <= 470; r += 86) {
      ctx.beginPath(); ctx.arc(W - 90, 210, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = "#DED3BF"; ctx.strokeRect(42.5, 42.5, W - 85, H - 85);

    var ink = "#1B1D1F", muted = "#726D63", accent = "#C25F45";
    var serif = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo",Georgia,serif';
    var sans = '"Noto Sans KR","Pretendard","Apple SD Gothic Neo",sans-serif';
    var mono = 'Menlo,Consolas,"Noto Sans Mono CJK KR",monospace';

    // header
    ctx.fillStyle = ink;
    ctx.font = "700 26px " + sans;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText("MOA LAB", 92, 118);
    ctx.font = "500 15px " + mono;
    ctx.fillStyle = muted;
    ctx.fillText("/ COLOR LAB", 224, 118);
    ctx.textAlign = "right";
    ctx.font = "500 15px " + mono;
    ctx.fillText("03 · PERSONAL COLOR", W - 92, 118);
    ctx.strokeStyle = "#DED3BF"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(92, 146); ctx.lineTo(W - 92, 146); ctx.stroke();

    // kicker
    var alias = (state.alias || "").trim();
    ctx.textAlign = "left";
    ctx.fillStyle = accent;
    ctx.font = "700 18px " + sans;
    ctx.fillText(alias ? "PERSONAL COLOR REPORT" : "MY PERSONAL COLOR", 92, 208);
    ctx.fillStyle = muted;
    ctx.font = "500 20px " + sans;
    var kicker = alias ? (alias + "님의 퍼스널컬러") : "나의 퍼스널컬러";
    ctx.fillText(kicker, 92, 244);

    // tone name
    var nameSize = 96;
    ctx.fillStyle = ink;
    ctx.font = "700 " + nameSize + "px " + serif;
    var nameW = ctx.measureText(tone.name).width;
    if (nameW > W - 184) {
      nameSize = Math.floor(nameSize * (W - 184) / nameW);
      ctx.font = "700 " + nameSize + "px " + serif;
    }
    ctx.fillText(tone.name, 88, 366);

    ctx.fillStyle = accent;
    ctx.font = "600 20px " + mono;
    var spaced = tone.en.split("").join(" ");
    ctx.fillText(spaced, 92, 406);

    // tagline
    ctx.fillStyle = "#4A4B4C";
    ctx.font = "400 29px " + sans;
    var lines = wrapText(ctx, tone.tagline, W - 184, 2);
    lines.forEach(function (ln, i) { ctx.fillText(ln, 92, 470 + i * 42); });

    // palette label
    ctx.fillStyle = muted;
    ctx.font = "600 15px " + mono;
    ctx.fillText("BEST COLORS", 92, 590);

    // 5 swatches
    var five = tone.best.slice(0, 5);
    var cx0 = 194, step = 173, cy = 700, rad = 56;
    five.forEach(function (c, i) {
      var cx = cx0 + i * step;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = c.hex; ctx.fill();
      ctx.strokeStyle = "rgba(25,27,29,.08)"; ctx.stroke();
      ctx.fillStyle = ink; ctx.textAlign = "center";
      ctx.font = "600 20px " + sans;
      ctx.fillText(c.n, cx, cy + rad + 36);
      ctx.fillStyle = muted;
      ctx.font = "500 15px " + mono;
      ctx.fillText(c.hex, cx, cy + rad + 62);
    });
    ctx.textAlign = "left";

    ctx.strokeStyle = "#DED3BF";
    ctx.beginPath(); ctx.moveTo(92, 842); ctx.lineTo(W - 92, 842); ctx.stroke();

    // stats
    var stats = [
      ["온도", Math.round((vec.t + 1) / 2 * 100), vec.t >= 0 ? "WARM" : "COOL"],
      ["명도", Math.round(vec.v * 100), vec.v >= 0.5 ? "LIGHT" : "DEEP"],
      ["채도", Math.round(vec.c * 100), vec.c >= 0.5 ? "CLEAR" : "MUTED"]
    ];
    stats.forEach(function (s, i) {
      var x = 92 + i * 288;
      ctx.fillStyle = muted; ctx.font = "600 15px " + sans;
      ctx.fillText(s[0] + " · " + s[2], x, 900);
      ctx.fillStyle = ink; ctx.font = "700 40px " + serif;
      ctx.fillText(String(s[1]), x, 948);
      ctx.fillStyle = "#E2D6C2";
      ctx.fillRect(x, 964, 236, 6);
      ctx.fillStyle = accent;
      ctx.fillRect(x, 964, Math.max(8, 236 * s[1] / 100), 6);
    });

    // card line
    ctx.fillStyle = ink;
    ctx.font = "500 33px " + serif;
    var cl = wrapText(ctx, "“" + tone.cardLine + "”", W - 200, 2);
    cl.forEach(function (ln, i) { ctx.fillText(ln, 92, 1068 + i * 46); });

    // palette strip (12 drape colors)
    var stripY = 1152, sw = (W - 184) / DRAPES.length;
    DRAPES.forEach(function (d, i) {
      ctx.fillStyle = d.hex;
      ctx.fillRect(92 + i * sw, stripY, sw + 0.5, 12);
    });

    // footer
    ctx.fillStyle = muted;
    ctx.font = "500 15px " + mono;
    ctx.fillText("total-portal.github.io/color", 92, 1234);
    ctx.textAlign = "right";
    ctx.fillText(todayKST(), W - 92, 1234);
    ctx.textAlign = "left";
    ctx.fillStyle = "#9A9487";
    ctx.font = "400 14px " + sans;
    ctx.fillText("사진과 응답은 기기 안에서만 분석됩니다 · 참고용 진단", 92, 1268);
  }

  el.cardAlias.addEventListener("input", function () {
    state.alias = this.value;
    scheduleCard();
  });

  function cardBlob() {
    return new Promise(function (res) {
      if (el.cardCanvas.toBlob) el.cardCanvas.toBlob(res, "image/png");
      else {
        var url = el.cardCanvas.toDataURL("image/png");
        res(dataURLtoBlob(url));
      }
    });
  }
  function dataURLtoBlob(url) {
    var parts = url.split(","), mime = /:(.*?);/.exec(parts[0])[1];
    var bin = atob(parts[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function fileName() {
    var n = state.result ? state.result.tone.name.replace(/\s+/g, "-") : "퍼스널컬러";
    return "컬러랩-퍼스널컬러-" + n + ".png";
  }
  function downloadCard() {
    drawCard();
    return cardBlob().then(function (blob) {
      if (!blob) { toast("이미지를 만들 수 없어요."); return; }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName();
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      toast("결과 카드를 저장했어요.");
      return blob;
    });
  }
  el.btnDownload = $("#btnDownload");
  el.btnDownload.addEventListener("click", downloadCard);

  $("#btnShare").addEventListener("click", function () {
    if (!state.result) return;
    var tone = state.result.tone;
    drawCard();
    cardBlob().then(function (blob) {
      if (!blob) { toast("이미지를 만들 수 없어요."); return; }
      var f = new File([blob], fileName(), { type: "image/png" });
      var text = "나의 퍼스널컬러는 " + tone.name + " · 컬러랩";
      if (navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) {
        navigator.share({ files: [f], title: "나의 퍼스널컬러 — " + tone.name, text: text })
          .catch(function () { /* 사용자가 취소한 경우 */ });
      } else if (navigator.share) {
        navigator.share({ title: "나의 퍼스널컬러 — " + tone.name, text: text, url: location.href })
          .catch(function () {});
      } else {
        downloadCard();
        toast("공유를 지원하지 않아 이미지로 저장했어요.", 3000);
      }
    });
  });

  /* ------------------------------------------------------------ brush slider */
  el.brush.addEventListener("input", function () {
    state.brush = +this.value;
    el.brushOut.textContent = this.value + "%";
    if (state.photoLoaded) {
      sampleAll(); updateResult("photo");
      showLoupe(state.selected);
      clearTimeout(el.brush._t);
      el.brush._t = setTimeout(hideLoupe, 700);
    }
  });
  $("#btnAuto").addEventListener("click", function () {
    if (!state.photoLoaded) return;
    autoPlace(); sampleAll(); updateResult("photo");
    showLoupe("skin"); setTimeout(hideLoupe, 700);
    toast("점을 사진에 맞게 다시 배치했어요.");
  });
  $("#btnDiagnose").addEventListener("click", function () {
    if (!state.photoLoaded) { toast("먼저 사진을 올려 주세요."); return; }
    updateResult("photo");
    el.result.hidden = false;
    el.result.scrollIntoView({ behavior: "smooth", block: "start" });
    toast("퍼스널컬러 진단을 완료했어요.");
  });

  /* ======================================================= outfit matcher */
  var mEl = {
    pickColor: $("#pickColor"), pickHex: $("#pickHex"), pickApply: $("#pickApply"),
    quickRow: $("#quickPalette"), quickChips: $("#quickChips"),
    clothFile: $("#clothFile"), clothCapture: $("#clothCapture"),
    clothStage: $("#clothStage"), clothCanvas: $("#clothCanvas"), clothPin: $("#clothPin"),
    msNum: $("#msNum"), msTier: $("#msTier"), msComment: $("#msComment"), msBars: $("#msBars"),
    msColorBox: $("#msColorBox"), msHex: $("#msHex"),
    matchFace: $("#matchFace"), matchFaceInner: $("#matchFaceInner"),
    tryonCanvas: $("#tryonCanvas"), tryonStyles: $("#tryonStyles"), tryonDrape: $("#tryonDrape"),
    tryonUpload: $("#tryonUpload"), tryonBadge: $("#tryonBadge"), tryonEmpty: $("#tryonEmpty"),
    fitY: $("#fitY"), fitScale: $("#fitScale"), fitYOut: $("#fitYOut"), fitScaleOut: $("#fitScaleOut"),
    fitReset: $("#fitReset"),
    barTemp: $("#barTemp"), barValue: $("#barValue"), barChroma: $("#barChroma"),
    barTempV: $("#barTempV"), barValueV: $("#barValueV"), barChromaV: $("#barChromaV")
  };

  var WARM_ANCHORS = [[0, -0.6], [15, -0.4], [30, 0.15], [45, 0.55], [70, 1.0], [90, 0.75], [110, 0.2], [140, -0.35], [170, -0.55], [210, -0.95], [250, -1.0], [290, -0.9], [320, -0.75], [345, -0.65], [360, -0.6]];
  function warmFromHue(h) {
    for (var i = 0; i < WARM_ANCHORS.length - 1; i++) {
      var a = WARM_ANCHORS[i], b = WARM_ANCHORS[i + 1];
      if (h >= a[0] && h <= b[0]) {
        var f = (h - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * f;
      }
    }
    return 0;
  }
  function colorProfile(hex) {
    var rgb = hexToRgb(hex);
    var lab = rgbToLab(rgb.r, rgb.g, rgb.b);
    return {
      hex: hex.toUpperCase(), L: lab.L, a: lab.a, b: lab.b, C: lab.C, H: lab.H,
      tc: warmFromHue(lab.H) * Math.min(1, lab.C / 10),
      vc: clamp((lab.L - 8) / 84, 0, 1),
      cc: clamp(lab.C / 55, 0, 1)
    };
  }
  function deltaE(p, q) {
    return Math.sqrt(Math.pow(p.L - q.L, 2) + Math.pow(p.a - q.a, 2) + Math.pow(p.b - q.b, 2));
  }

  var TONE_STATS = (function () {
    var out = {};
    Object.keys(TONES).forEach(function (k) {
      var items = TONES[k].best.map(function (c) {
        var p = colorProfile(c.hex); p.n = c.n; return p;
      });
      var mean = { tc: 0, vc: 0, cc: 0 };
      items.forEach(function (p) { mean.tc += p.tc; mean.vc += p.vc; mean.cc += p.cc; });
      mean.tc /= items.length; mean.vc /= items.length; mean.cc /= items.length;
      out[k] = { items: items, mean: mean };
    });
    return out;
  })();

  var matchState = { hex: "#C08A55", profile: colorProfile("#C08A55"), result: null, cloth: null, touched: false };

  function matchAgainstTone(hex) {
    if (!state.result) return null;
    var tone = state.result.tone, key = state.result.key;
    var stats = TONE_STATS[key];
    var p = colorProfile(hex);
    var neutral = p.C < 9;
    var nearest = null, minDE = Infinity;
    stats.items.forEach(function (q) {
      var d = deltaE(p, q);
      if (d < minDE) { minDE = d; nearest = q; }
    });

    var score;
    if (neutral) {
      score = Math.round(64 + 34 * (1 - Math.abs(p.vc - stats.mean.vc)));
    } else {
      score = Math.round(clamp(100 - Math.max(0, minDE - 6) * 1.6, 0, 100));
    }
    score = clamp(score, 0, 100);

    var tier = score >= 90 ? "great" : (score >= 70 ? "ok" : "bad");
    var tierLabel = tier === "great" ? "찰떡이에요" : (tier === "ok" ? "무난해요" : "주의가 필요해요");

    var tempGap = p.tc - nearest.tc;
    var valGap = p.vc - nearest.vc;
    var chrGap = p.cc - nearest.cc;
    var comment;
    if (tier === "great") {
      comment = neutral
        ? "무채색이라 얼굴을 방해하지 않아요. “" + tone.name + "” 팔레트의 밝기와 잘 맞습니다."
        : "안색을 환하게 살려 주는 톤이에요. 팔레트의 “" + nearest.n + "”와 결이 잘 맞습니다.";
    } else if (tier === "ok") {
      comment = neutral
        ? "기본색으로 무난하게 소화돼요. 얼굴 가까이엔 밝은 색을 한 겹 더해 보세요."
        : "무난하게 소화되는 색이에요. 팔레트의 “" + nearest.n + "”와 비슷한 계열이라 부담이 적습니다.";
    } else if (tempGap > 0.45) {
      comment = "팔레트보다 따뜻한 기운이 강해 피부가 붉게 도드라질 수 있어요. 얼굴 가까이는 피하는 편이 좋아요.";
    } else if (tempGap < -0.45) {
      comment = "팔레트보다 차가운 기운이 강해 피부가 다소 노랗게 뜰 수 있어요. 밝은 이너로 얼굴을 받쳐 주세요.";
    } else if (valGap < -0.22) {
      comment = "팔레트보다 어두워 얼굴이 무거워 보일 수 있어요. 밝은 이너나 가벼운 소재로 받쳐 주세요.";
    } else if (valGap > 0.22) {
      comment = "팔레트보다 밝아 얼굴이 떠 보일 수 있어요. 아우터처럼 넓은 면에는 피하는 편이 좋아요.";
    } else if (chrGap > 0.25) {
      comment = "채도가 높아 옷이 얼굴보다 먼저 보일 수 있어요. 포인트 소품으로만 쓰면 좋아요.";
    } else if (chrGap < -0.25) {
      comment = "색이 탁해 생기가 덜 살아나 보일 수 있어요. 밝고 맑은 톤으로 대체해 보세요.";
    } else {
      comment = "내 팔레트와 거리가 있는 색이에요. 가방·신발 같은 포인트로만 쓰면 부담이 덜해요.";
    }

    var bars = neutral
      ? { t: 50, v: Math.round((1 - Math.abs(p.vc - stats.mean.vc)) * 100), c: 55 }
      : {
        t: Math.round(clamp(1 - Math.abs(tempGap) / 1.4, 0, 1) * 100),
        v: Math.round(clamp(1 - Math.abs(valGap) / 0.8, 0, 1) * 100),
        c: Math.round(clamp(1 - Math.abs(chrGap) / 0.7, 0, 1) * 100)
      };

    return { score: score, tier: tier, tierLabel: tierLabel, comment: comment, bars: bars, nearest: nearest, neutral: neutral };
  }

  function setMatchBars(bars) {
    if (!bars) { mEl.msBars.hidden = true; return; }
    mEl.msBars.hidden = false;
    [[mEl.barTemp, mEl.barTempV, bars.t], [mEl.barValue, mEl.barValueV, bars.v], [mEl.barChroma, mEl.barChromaV, bars.c]].forEach(function (row) {
      row[0].style.width = row[2] + "%";
      row[1].textContent = row[2] + "%";
    });
  }

  function updateMatcher(syncInputs) {
    var hex = matchState.hex;
    var p = matchState.profile = colorProfile(hex);
    mEl.msColorBox.style.setProperty("--pick", hex);
    mEl.matchFace.style.setProperty("--pick", hex);
    drawTryon();
    mEl.msHex.textContent = hex;
    if (syncInputs) {
      mEl.pickColor.value = hex.toLowerCase();
      mEl.pickHex.value = hex;
    }
    $$(".quick-chip", mEl.quickChips).forEach(function (b) {
      b.classList.toggle("is-on", b.dataset.hex.toUpperCase() === hex);
    });

    var res = matchAgainstTone(hex);
    matchState.result = res;
    if (!res) {
      mEl.msNum.innerHTML = "?";
      mEl.msNum.classList.add("is-empty");
      mEl.msTier.textContent = "진단 후 점수가 나와요";
      mEl.msTier.className = "ms-tier";
      mEl.msComment.textContent = "먼저 위에서 퍼스널컬러를 진단하면, 고른 색이 얼마나 어울리는지 점수로 알려 드려요.";
      setMatchBars(null);
      return;
    }
    mEl.msNum.classList.remove("is-empty");
    mEl.msNum.innerHTML = res.score + "<small>점</small>";
    mEl.msTier.textContent = res.tierLabel;
    mEl.msTier.className = "ms-tier " + (res.tier === "great" ? "is-great" : res.tier === "ok" ? "is-ok" : "is-bad");
    mEl.msComment.textContent = res.comment;
    setMatchBars(res.bars);
  }

  function renderQuickPalette() {
    if (!state.result) { mEl.quickRow.hidden = true; return; }
    mEl.quickRow.hidden = false;
    mEl.quickChips.innerHTML = state.result.tone.best.map(function (c) {
      return '<button type="button" class="quick-chip" data-hex="' + c.hex + '" style="--c:' + c.hex + '" aria-label="' + c.n + " " + c.hex + '" title="' + c.n + " " + c.hex + '"></button>';
    }).join("");
    $$(".quick-chip", mEl.quickChips).forEach(function (b) {
      b.addEventListener("click", function () {
        matchState.touched = true;
        matchState.hex = b.dataset.hex;
        updateMatcher(true);
      });
    });
  }

  /* --------------------------------------------------------- try-on (착장) ---- */
  var tryon = {
    style: "tee", fitY: 0, fitScale: 100, drapeBg: false,
    img: null, imgSrc: ""
  };

  var GARMENTS = {
    tee: {
      label: "라운드 티셔츠",
      body: "M -0.132 0.014 C -0.27 0.006 -0.41 0.020 -0.555 0.052 C -0.605 0.075 -0.630 0.185 -0.638 0.30 L -0.448 0.385 L -0.462 1.36 L 0.462 1.36 L 0.448 0.385 L 0.638 0.30 C 0.630 0.185 0.605 0.075 0.555 0.052 C 0.41 0.020 0.27 0.006 0.132 0.014 C 0.082 0.046 0.042 0.072 0 0.08 C -0.042 0.072 -0.082 0.046 -0.132 0.014 Z",
      neck: "M -0.132 0.014 C -0.082 0.046 -0.042 0.072 0 0.08 C 0.042 0.072 0.082 0.046 0.132 0.014"
    },
    vneck: {
      label: "브이넥 니트",
      body: "M -0.145 0.014 C -0.28 0.006 -0.42 0.020 -0.560 0.054 C -0.612 0.078 -0.636 0.19 -0.644 0.31 L -0.458 0.65 L -0.462 1.36 L 0.462 1.36 L 0.458 0.65 L 0.644 0.31 C 0.636 0.19 0.612 0.078 0.560 0.054 C 0.42 0.020 0.28 0.006 0.145 0.014 L 0 0.275 L -0.145 0.014 Z",
      neck: "M -0.145 0.014 L 0 0.275 L 0.145 0.014"
    },
    shirt: {
      label: "카라 셔츠",
      body: "M -0.14 0.014 C -0.28 0.006 -0.43 0.020 -0.568 0.054 C -0.620 0.080 -0.648 0.20 -0.656 0.34 L -0.590 1.36 L 0.590 1.36 L 0.656 0.34 C 0.648 0.20 0.620 0.080 0.568 0.054 C 0.43 0.020 0.28 0.006 0.14 0.014 C 0.09 0.042 0.045 0.06 0 0.062 C -0.045 0.06 -0.09 0.042 -0.14 0.014 Z",
      neck: "M -0.14 0.014 C -0.09 0.042 -0.045 0.06 0 0.062 C 0.045 0.06 0.09 0.042 0.14 0.014"
    },
    blazer: {
      label: "블레이저",
      body: "M -0.155 0.014 C -0.30 0.006 -0.45 0.020 -0.585 0.056 C -0.638 0.084 -0.668 0.22 -0.678 0.35 L -0.610 1.36 L 0.610 1.36 L 0.678 0.35 C 0.668 0.22 0.638 0.084 0.585 0.056 C 0.45 0.020 0.30 0.006 0.155 0.014 C 0.095 0.045 0.048 0.06 0 0.062 C -0.048 0.06 -0.095 0.045 -0.155 0.014 Z",
      neck: "M -0.155 0.014 C -0.095 0.045 -0.048 0.06 0 0.062 C 0.048 0.06 0.095 0.045 0.155 0.014"
    }
  };

  function shadeHex(hex, amt) {
    var c = hexToRgb(hex), t = Math.min(1, Math.abs(amt));
    var f = function (v) { return Math.round(amt < 0 ? v * (1 - t) : v + (255 - v) * t); };
    return "rgb(" + f(c.r) + "," + f(c.g) + "," + f(c.b) + ")";
  }

  function pathOf(d) { return new Path2D(d); }
  function fillD(ctx, d, style) { ctx.fillStyle = style; ctx.fill(pathOf(d)); }
  function strokeD(ctx, d, style, wdt, dash) {
    ctx.strokeStyle = style;
    ctx.lineWidth = wdt;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke(pathOf(d));
    if (dash) ctx.setLineDash([]);
  }

  function paintCloth(ctx, d, hex) {
    var g = ctx.createLinearGradient(-0.6, 0, 0.6, 0);
    g.addColorStop(0, shadeHex(hex, -0.26));
    g.addColorStop(0.16, shadeHex(hex, -0.05));
    g.addColorStop(0.40, shadeHex(hex, 0.13));
    g.addColorStop(0.58, shadeHex(hex, 0.02));
    g.addColorStop(0.84, shadeHex(hex, -0.11));
    g.addColorStop(1, shadeHex(hex, -0.30));
    ctx.fillStyle = g;
    ctx.fill(pathOf(d));
    var v = ctx.createLinearGradient(0, -0.02, 0, 1.30);
    v.addColorStop(0, "rgba(255,255,255,0.15)");
    v.addColorStop(0.22, "rgba(255,255,255,0)");
    v.addColorStop(0.62, "rgba(0,0,0,0.02)");
    v.addColorStop(1, "rgba(0,0,0,0.24)");
    ctx.fillStyle = v;
    ctx.fill(pathOf(d));
  }

  function foldLine(ctx, d, alpha, width, shift) {
    var a = alpha == null ? 0.07 : alpha, w = width || 0.02;
    ctx.save();
    ctx.lineCap = "round";
    strokeD(ctx, d, "rgba(0,0,0," + a + ")", w);
    ctx.translate(shift == null ? 0.008 : shift, 0.006);
    strokeD(ctx, d, "rgba(255,255,255," + (a * 1.5) + ")", w * 0.42);
    ctx.restore();
  }

  function drawTee(ctx, hex) {
    var g = GARMENTS.tee;
    paintCloth(ctx, g.body, hex);
    ctx.save(); ctx.clip(pathOf(g.body));
    strokeD(ctx, g.neck, shadeHex(hex, -0.17), 0.026);
    strokeD(ctx, g.neck, shadeHex(hex, 0.22), 0.007);
    strokeD(ctx, "M -0.632 0.295 L -0.450 0.383", shadeHex(hex, -0.14), 0.026);
    strokeD(ctx, "M 0.632 0.295 L 0.450 0.383", shadeHex(hex, -0.14), 0.026);
    strokeD(ctx, "M -0.440 0.360 C -0.452 0.62 -0.460 0.98 -0.462 1.34", "rgba(0,0,0,.17)", 0.016);
    strokeD(ctx, "M -0.426 0.372 C -0.436 0.62 -0.444 0.98 -0.446 1.34", "rgba(255,255,255,.10)", 0.006);
    strokeD(ctx, "M 0.440 0.360 C 0.452 0.62 0.460 0.98 0.462 1.34", "rgba(0,0,0,.17)", 0.016);
    strokeD(ctx, "M 0.426 0.372 C 0.436 0.62 0.444 0.98 0.446 1.34", "rgba(255,255,255,.10)", 0.006);
    strokeD(ctx, "M -0.44 0.40 C -0.30 0.44 -0.12 0.46 0 0.46", "rgba(255,255,255,.10)", 0.012);
    strokeD(ctx, "M 0.44 0.40 C 0.30 0.44 0.12 0.46 0 0.46", "rgba(255,255,255,.10)", 0.012);
    foldLine(ctx, "M -0.30 0.38 C -0.35 0.62 -0.33 0.92 -0.37 1.30", 0.05, 0.022);
    foldLine(ctx, "M 0.16 0.42 C 0.21 0.60 0.18 0.82 0.23 1.06", 0.042, 0.018);
    foldLine(ctx, "M 0.34 0.62 C 0.38 0.80 0.36 1.00 0.40 1.22", 0.045, 0.02);
    foldLine(ctx, "M -0.08 0.72 C -0.02 0.86 -0.05 1.02 0.00 1.20", 0.032, 0.016);
    ctx.restore();
    strokeD(ctx, g.body, "rgba(28,20,14,.18)", 0.006);
  }

  function drawVneck(ctx, hex) {
    var g = GARMENTS.vneck;
    paintCloth(ctx, g.body, hex);
    ctx.save(); ctx.clip(pathOf(g.body));
    strokeD(ctx, g.neck, shadeHex(hex, -0.16), 0.028);
    strokeD(ctx, g.neck, shadeHex(hex, 0.18), 0.007);
    for (var x = -0.44; x <= 0.441; x += 0.024) {
      var top = 0.09 + Math.abs(x) * 0.52;
      strokeD(ctx, "M " + x.toFixed(3) + " " + top.toFixed(3) + " L " + (x * 0.94).toFixed(3) + " 1.36", "rgba(0,0,0,.05)", 0.005);
      strokeD(ctx, "M " + (x + 0.012).toFixed(3) + " " + top.toFixed(3) + " L " + ((x + 0.012) * 0.94).toFixed(3) + " 1.36", "rgba(255,255,255,.045)", 0.004);
    }
    strokeD(ctx, "M -0.604 0.585 L -0.437 0.598", shadeHex(hex, -0.15), 0.030);
    strokeD(ctx, "M 0.604 0.585 L 0.437 0.598", shadeHex(hex, -0.15), 0.030);
    strokeD(ctx, "M -0.437 0.612 C -0.446 0.84 -0.456 1.10 -0.46 1.34", "rgba(0,0,0,.10)", 0.010);
    strokeD(ctx, "M 0.437 0.612 C 0.446 0.84 0.456 1.10 0.46 1.34", "rgba(0,0,0,.10)", 0.010);
    foldLine(ctx, "M -0.26 0.40 C -0.32 0.66 -0.30 0.98 -0.35 1.30", 0.045, 0.02);
    foldLine(ctx, "M 0.18 0.46 C 0.24 0.70 0.21 0.96 0.27 1.22", 0.04, 0.018);
    foldLine(ctx, "M 0.36 0.34 C 0.42 0.44 0.40 0.56 0.45 0.66", 0.035, 0.016);
    ctx.restore();
    strokeD(ctx, g.body, "rgba(28,20,14,.18)", 0.006);
  }

  function drawShirt(ctx, hex) {
    var g = GARMENTS.shirt;
    paintCloth(ctx, g.body, hex);
    ctx.save(); ctx.clip(pathOf(g.body));
    fillD(ctx, "M -0.14 0.014 C -0.09 0.042 -0.045 0.06 0 0.062 C 0.045 0.06 0.09 0.042 0.14 0.014 L 0.045 0.10 L -0.045 0.10 Z", "rgba(20,14,8,.26)");
    fillD(ctx, "M -0.032 0.07 L 0.032 0.07 L 0.032 1.30 L -0.032 1.30 Z", shadeHex(hex, 0.07));
    strokeD(ctx, "M -0.032 0.08 L -0.032 1.30", "rgba(0,0,0,.14)", 0.006);
    strokeD(ctx, "M 0.032 0.08 L 0.032 1.30", "rgba(0,0,0,.14)", 0.006);
    strokeD(ctx, "M -0.025 0.08 L -0.025 1.30", "rgba(255,255,255,.24)", 0.004);
    strokeD(ctx, "M -0.011 0.11 L -0.011 1.29", "rgba(255,255,255,.18)", 0.003, [0.016, 0.014]);
    strokeD(ctx, "M 0.011 0.11 L 0.011 1.29", "rgba(255,255,255,.18)", 0.003, [0.016, 0.014]);
    [0.22, 0.40, 0.58, 0.76, 0.94].forEach(function (y) {
      var bg = ctx.createRadialGradient(-0.006, y - 0.007, 0.001, 0, y, 0.017);
      bg.addColorStop(0, shadeHex(hex, 0.45));
      bg.addColorStop(1, shadeHex(hex, -0.48));
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, y, 0.015, 0, Math.PI * 2); ctx.fill();
      strokeD(ctx, "M -0.007 " + (y - 0.003) + " L 0.007 " + (y + 0.003), "rgba(0,0,0,.3)", 0.0025);
    });
    // 카라 밴드 + 깃
    strokeD(ctx, g.neck, shadeHex(hex, -0.12), 0.034);
    strokeD(ctx, g.neck, shadeHex(hex, 0.12), 0.008);
    var colG = ctx.createLinearGradient(0, 0.0, 0, 0.18);
    colG.addColorStop(0, shadeHex(hex, 0.14));
    colG.addColorStop(1, shadeHex(hex, -0.02));
    ctx.fillStyle = colG;
    ctx.fill(pathOf("M -0.132 0.012 L -0.212 0.062 L -0.048 0.182 L -0.020 0.104 Z"));
    ctx.fill(pathOf("M 0.132 0.012 L 0.212 0.062 L 0.048 0.182 L 0.020 0.104 Z"));
    strokeD(ctx, "M -0.132 0.012 L -0.212 0.062 L -0.048 0.182", "rgba(255,255,255,.34)", 0.005);
    strokeD(ctx, "M 0.132 0.012 L 0.212 0.062 L 0.048 0.182", "rgba(255,255,255,.34)", 0.005);
    strokeD(ctx, "M -0.212 0.062 L -0.048 0.182", "rgba(0,0,0,.20)", 0.006);
    strokeD(ctx, "M 0.212 0.062 L 0.048 0.182", "rgba(0,0,0,.20)", 0.006);
    strokeD(ctx, "M -0.020 0.104 L -0.048 0.182", "rgba(0,0,0,.16)", 0.006);
    strokeD(ctx, "M 0.020 0.104 L 0.048 0.182", "rgba(0,0,0,.16)", 0.006);
    strokeD(ctx, "M -0.132 0.012 L -0.020 0.104", "rgba(0,0,0,.10)", 0.004);
    strokeD(ctx, "M 0.132 0.012 L 0.020 0.104", "rgba(0,0,0,.10)", 0.004);
    // 가슴 포켓
    strokeD(ctx, "M -0.275 0.44 L -0.16 0.428 L -0.158 0.512 L -0.273 0.524 Z", "rgba(0,0,0,.13)", 0.005);
    strokeD(ctx, "M -0.275 0.448 L -0.16 0.436", "rgba(255,255,255,.22)", 0.0035);
    // 진동선·옆선
    strokeD(ctx, "M -0.455 0.345 C -0.43 0.60 -0.43 0.95 -0.44 1.30", "rgba(0,0,0,.12)", 0.007);
    strokeD(ctx, "M 0.455 0.345 C 0.43 0.60 0.43 0.95 0.44 1.30", "rgba(0,0,0,.12)", 0.007);
    strokeD(ctx, "M -0.575 0.34 C -0.56 0.70 -0.57 1.05 -0.578 1.34", "rgba(0,0,0,.10)", 0.009);
    strokeD(ctx, "M 0.575 0.34 C 0.56 0.70 0.57 1.05 0.578 1.34", "rgba(0,0,0,.10)", 0.009);
    foldLine(ctx, "M -0.34 0.46 C -0.39 0.72 -0.37 1.00 -0.41 1.30", 0.045, 0.02);
    foldLine(ctx, "M 0.19 0.50 C 0.25 0.74 0.22 1.00 0.27 1.28", 0.04, 0.018);
    foldLine(ctx, "M 0.42 0.56 C 0.48 0.78 0.46 1.02 0.51 1.28", 0.035, 0.016);
    ctx.restore();
    strokeD(ctx, g.body, "rgba(28,20,14,.20)", 0.006);
  }

  function drawBlazer(ctx, hex) {
    var g = GARMENTS.blazer;
    paintCloth(ctx, g.body, hex);
    ctx.save(); ctx.clip(pathOf(g.body));
    var inner = ctx.createLinearGradient(-0.12, 0, 0.12, 1.3);
    inner.addColorStop(0, "#efe7d8");
    inner.addColorStop(0.5, "#faf5ea");
    inner.addColorStop(1, "#ded4c2");
    fillD(ctx, "M -0.18 0.015 C -0.10 0.05 -0.05 0.064 0 0.064 C 0.05 0.064 0.10 0.05 0.18 0.015 L 0.108 0.42 L 0.122 1.36 L -0.122 1.36 L -0.108 0.42 Z", inner);
    strokeD(ctx, "M -0.108 0.42 L -0.122 1.36", "rgba(90,70,45,.18)", 0.005);
    strokeD(ctx, "M 0.108 0.42 L 0.122 1.36", "rgba(90,70,45,.18)", 0.005);
    // 라펠
    var lapG = ctx.createLinearGradient(0, 0.0, 0, 0.58);
    lapG.addColorStop(0, shadeHex(hex, 0.14));
    lapG.addColorStop(0.55, shadeHex(hex, 0.04));
    lapG.addColorStop(1, shadeHex(hex, 0.0));
    ctx.fillStyle = lapG;
    ctx.fill(pathOf("M -0.155 0.014 L -0.300 0.056 L -0.218 0.158 L -0.200 0.33 L -0.134 0.47 L -0.100 0.39 L -0.116 0.22 Z"));
    ctx.fill(pathOf("M 0.155 0.014 L 0.300 0.056 L 0.218 0.158 L 0.200 0.33 L 0.134 0.47 L 0.100 0.39 L 0.116 0.22 Z"));
    strokeD(ctx, "M -0.155 0.014 L -0.300 0.056 L -0.218 0.158 L -0.200 0.33 L -0.134 0.47", "rgba(255,255,255,.26)", 0.006);
    strokeD(ctx, "M 0.155 0.014 L 0.300 0.056 L 0.218 0.158 L 0.200 0.33 L 0.134 0.47", "rgba(255,255,255,.26)", 0.006);
    strokeD(ctx, "M -0.106 0.40 L -0.122 0.22", "rgba(0,0,0,.18)", 0.009);
    strokeD(ctx, "M 0.106 0.40 L 0.122 0.22", "rgba(0,0,0,.18)", 0.009);
    strokeD(ctx, "M -0.134 0.47 L -0.142 1.36", "rgba(0,0,0,.20)", 0.010);
    strokeD(ctx, "M 0.134 0.47 L 0.142 1.36", "rgba(0,0,0,.20)", 0.010);

    
    
    strokeD(ctx, g.neck, shadeHex(hex, -0.13), 0.032);
    strokeD(ctx, g.neck, shadeHex(hex, 0.14), 0.008);
    var bg = ctx.createRadialGradient(0.022, 0.628, 0.002, 0.03, 0.636, 0.021);
    bg.addColorStop(0, shadeHex(hex, 0.5));
    bg.addColorStop(1, shadeHex(hex, -0.5));
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0.03, 0.636, 0.018, 0, Math.PI * 2); ctx.fill();
    // 포켓 플랩
    fillD(ctx, "M -0.44 0.70 L -0.255 0.688 L -0.250 0.742 L -0.435 0.756 Z", shadeHex(hex, -0.08));
    fillD(ctx, "M 0.44 0.70 L 0.255 0.688 L 0.250 0.742 L 0.435 0.756 Z", shadeHex(hex, -0.08));
    strokeD(ctx, "M -0.44 0.70 L -0.255 0.688", "rgba(255,255,255,.22)", 0.005);
    strokeD(ctx, "M 0.44 0.70 L 0.255 0.688", "rgba(255,255,255,.22)", 0.005);
    // 어깨 패드 선
    strokeD(ctx, "M -0.50 0.055 C -0.47 0.14 -0.455 0.24 -0.452 0.36", "rgba(0,0,0,.12)", 0.007);
    strokeD(ctx, "M 0.50 0.055 C 0.47 0.14 0.455 0.24 0.452 0.36", "rgba(0,0,0,.12)", 0.007);
    strokeD(ctx, "M -0.44 0.40 C -0.30 0.44 -0.12 0.46 0 0.46", "rgba(255,255,255,.10)", 0.010);
    strokeD(ctx, "M 0.44 0.40 C 0.30 0.44 0.12 0.46 0 0.46", "rgba(255,255,255,.10)", 0.010);
    foldLine(ctx, "M -0.45 0.44 C -0.49 0.72 -0.47 1.00 -0.51 1.30", 0.042, 0.02);
    foldLine(ctx, "M 0.24 0.78 C 0.30 0.96 0.28 1.14 0.33 1.32", 0.042, 0.018);
    foldLine(ctx, "M -0.20 0.80 C -0.24 1.00 -0.22 1.16 -0.25 1.32", 0.032, 0.016);
    ctx.restore();
    strokeD(ctx, g.body, "rgba(24,18,12,.24)", 0.007);
  }

  var GARMENT_PAINT = { tee: drawTee, vneck: drawVneck, shirt: drawShirt, blazer: drawBlazer };

  function drawGarment(ctx, style, hex, cx, neckY, shoulder) {
    ctx.save();
    ctx.translate(cx, neckY);
    ctx.scale(shoulder, shoulder);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    (GARMENT_PAINT[style] || drawTee)(ctx, hex);
    ctx.restore();
  }

  function tryonCrop(W, H, fb) {
    var targetFaceW = W * 0.32;
    // 사진이 캔버스보다 좁으면 빈 여백이 생기므로, 사진 폭을 채우는 배율을 하한으로 둡니다.
    var s = Math.max(targetFaceW / Math.max(8, fb.faceW), W / Math.max(8, fb.w));
    var cw = W / s, ch = H / s;
    var sx = fb.chinX - cw / 2;
    var sy = fb.chinY - ch * 0.46;
    if (cw >= fb.w) sx = (fb.w - cw) / 2; else sx = clamp(sx, 0, fb.w - cw);
    if (ch >= fb.h) sy = (fb.h - ch) / 2; else sy = clamp(sy, 0, fb.h - ch);
    return { s: s, sx: sx, sy: sy, cw: cw, ch: ch };
  }

  function drawSilhouette(ctx, W, H) {
    var cx = W * 0.5, ry = W * 0.205, rx = W * 0.152, headY = H * 0.275;
    var chinY = headY + ry;
    // 뒤통수 머리 — 턱 아래로 내려오지 않게 위쪽만
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, headY + ry * 0.28);
    ctx.clip();
    ctx.fillStyle = "#3a2f26";
    ctx.beginPath(); ctx.ellipse(cx, headY - ry * 0.05, rx * 1.16, ry * 1.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 목
    var gn = ctx.createLinearGradient(cx - rx * 0.5, headY, cx + rx * 0.7, headY + ry * 1.7);
    gn.addColorStop(0, "#e2c4aa");
    gn.addColorStop(1, "#c9a689");
    ctx.fillStyle = gn;
    var nw = rx * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx - nw, chinY - ry * 0.10);
    ctx.lineTo(cx + nw, chinY - ry * 0.10);
    ctx.lineTo(cx + nw * 1.20, chinY + ry * 0.80);
    ctx.lineTo(cx - nw * 1.20, chinY + ry * 0.80);
    ctx.closePath(); ctx.fill();
    // 얼굴
    var gf = ctx.createLinearGradient(cx - rx, headY - ry, cx + rx, chinY);
    gf.addColorStop(0, "#f1d8c0");
    gf.addColorStop(0.6, "#e4c5a8");
    gf.addColorStop(1, "#cea88c");
    ctx.fillStyle = gf;
    ctx.beginPath(); ctx.ellipse(cx, headY, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    // 앞머리 — 이마 위를 덮는 캡
    ctx.fillStyle = "#3a2f26";
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.05, headY - ry * 0.02);
    ctx.bezierCurveTo(cx - rx * 1.05, headY - ry * 1.62, cx + rx * 1.05, headY - ry * 1.62, cx + rx * 1.05, headY - ry * 0.02);
    ctx.bezierCurveTo(cx + rx * 0.94, headY - ry * 0.50, cx + rx * 0.58, headY - ry * 0.60, cx, headY - ry * 0.56);
    ctx.bezierCurveTo(cx - rx * 0.58, headY - ry * 0.60, cx - rx * 0.94, headY - ry * 0.50, cx - rx * 1.05, headY - ry * 0.02);
    ctx.closePath(); ctx.fill();
    // 눈·코·입은 그리지 않고 실루엣으로 둡니다.
    return { chinX: cx, chinY: chinY, faceW: rx * 2.02, faceH: ry * 1.52 };
  }

  function drawTryon() {
    var cv = mEl.tryonCanvas;
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var W = cv.width, H = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
    if (tryon.drapeBg) {
      bg.addColorStop(0, shadeHex(matchState.hex, 0.30));
      bg.addColorStop(0.55, shadeHex(matchState.hex, 0.04));
      bg.addColorStop(1, shadeHex(matchState.hex, -0.22));
    } else {
      bg.addColorStop(0, "#f5f0e6");
      bg.addColorStop(0.55, "#eae3d4");
      bg.addColorStop(1, "#dcd3c1");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var fb = state.faceBox;
    var photo = (state.photoLoaded && tryon.img && tryon.img.complete && tryon.img.naturalWidth) ? tryon.img : null;
    var chinX, chinY, faceWc, faceHc;
    // 배경까지 고른 색일 때는 사진을 살짝 안쪽에 두어 테두리가 드레이프처럼 보이게 합니다.
    var pad = tryon.drapeBg ? Math.round(Math.min(W, H) * 0.05) : 0;
    var ox = pad, oy = pad, vw = W - pad * 2, vh = H - pad * 2;
    if (pad) {
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(ox, oy, vw, vh, Math.round(W * 0.02));
      else ctx.rect(ox, oy, vw, vh);
      ctx.clip();
    }
    if (photo && fb) {
      var c = tryonCrop(vw, vh, fb);
      ctx.drawImage(photo, c.sx, c.sy, c.cw, c.ch, ox, oy, vw, vh);
      chinX = ox + (fb.chinX - c.sx) * c.s;
      chinY = oy + (fb.chinY - c.sy) * c.s;
      faceWc = fb.faceW * c.s;
      faceHc = fb.faceH * c.s;
    } else if (photo) {
      var pf = { w: photo.naturalWidth, h: photo.naturalHeight, chinX: photo.naturalWidth * 0.5, chinY: photo.naturalHeight * 0.62, faceW: photo.naturalWidth * 0.34 };
      var c2 = tryonCrop(vw, vh, pf);
      ctx.drawImage(photo, c2.sx, c2.sy, c2.cw, c2.ch, ox, oy, vw, vh);
      chinX = ox + vw * 0.5; chinY = oy + vh * 0.56; faceWc = pf.faceW * c2.s; faceHc = faceWc * 1.45;
    } else {
      var sil = drawSilhouette(ctx, W, H);
      chinX = sil.chinX; chinY = sil.chinY; faceWc = sil.faceW; faceHc = sil.faceH;
    }

    var scale = clamp(tryon.fitScale, 60, 160) / 100;
    var shoulder = faceWc * 2.05 * scale;
    var neckY = chinY + faceHc * 0.17 + (tryon.fitY / 40) * H * 0.10;
    drawGarment(ctx, tryon.style, matchState.hex, chinX, neckY, shoulder);

    // 턱 밑 그림자 — 옷이 얼굴에 자연스럽게 얹히도록
    var sy = neckY + faceHc * 0.07;
    var jg = ctx.createRadialGradient(chinX, sy, faceWc * 0.06, chinX, sy, faceWc * 0.78);
    jg.addColorStop(0, "rgba(30,20,14,.24)");
    jg.addColorStop(0.55, "rgba(30,20,14,.09)");
    jg.addColorStop(1, "rgba(30,20,14,0)");
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(chinX, sy, faceWc * 0.52, faceHc * 0.17, 0, 0, Math.PI * 2);
    ctx.fillStyle = jg;
    ctx.fill();
    ctx.restore();

    // 비네트
    var vg = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.25, W * 0.5, H * 0.45, W * 0.85);
    vg.addColorStop(0, "rgba(20,16,12,0)");
    vg.addColorStop(1, "rgba(20,16,12,.18)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    if (pad) ctx.restore();
  }

  function syncTryonPhoto() {
    if (!state.photoLoaded || !state.photoURL) {
      tryon.img = null;
      tryon.imgSrc = "";
      return;
    }
    if (tryon.imgSrc === state.photoURL) return;
    tryon.imgSrc = state.photoURL;
    var im = new Image();
    im.onload = function () { tryon.img = im; drawTryon(); };
    im.src = state.photoURL;
  }

  function showTryonBadge() {
    var b = mEl.tryonBadge;
    if (!b) return;
    b.hidden = false;
    b.classList.add("is-on");
    clearTimeout(showTryonBadge._t);
    showTryonBadge._t = setTimeout(function () { b.classList.remove("is-on"); }, 4600);
  }

  function renderMatchFace() {
    syncTryonPhoto();
    if (mEl.matchFace) mEl.matchFace.style.setProperty("--pick", matchState.hex);
    if (mEl.tryonEmpty) mEl.tryonEmpty.hidden = !!state.photoLoaded;
    drawTryon();
  }

  function setTryonStyle(style, silent) {
    if (!GARMENTS[style]) return;
    tryon.style = style;
    $$(".tryon-style", mEl.tryonStyles).forEach(function (b) {
      var on = b.dataset.style === style;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    drawTryon();
    if (!silent) {
      var dug = { tee: "라운드 티셔츠", vneck: "브이넥 니트", shirt: "카라 셔츠", blazer: "블레이저" }[style];
      toast(dug + "로 입혀 봤어요.", 1600);
    }
  }

  function resetTryonFit() {
    tryon.fitY = 0;
    tryon.fitScale = 100;
    if (mEl.fitY) mEl.fitY.value = "0";
    if (mEl.fitScale) mEl.fitScale.value = "100";
    if (mEl.fitYOut) mEl.fitYOut.textContent = "0";
    if (mEl.fitScaleOut) mEl.fitScaleOut.textContent = "100%";
    drawTryon();
  }

  if (mEl.tryonStyles) {
    mEl.tryonStyles.addEventListener("click", function (e) {
      var b = e.target.closest("[data-style]");
      if (b) setTryonStyle(b.dataset.style);
    });
  }
  if (mEl.fitY) {
    mEl.fitY.addEventListener("input", function () {
      tryon.fitY = +this.value;
      if (mEl.fitYOut) mEl.fitYOut.textContent = this.value;
      drawTryon();
    });
  }
  if (mEl.fitScale) {
    mEl.fitScale.addEventListener("input", function () {
      tryon.fitScale = +this.value;
      if (mEl.fitScaleOut) mEl.fitScaleOut.textContent = this.value + "%";
      drawTryon();
    });
  }
  if (mEl.fitReset) mEl.fitReset.addEventListener("click", function () { resetTryonFit(); });
  if (mEl.tryonDrape) {
    mEl.tryonDrape.addEventListener("click", function () {
      tryon.drapeBg = !tryon.drapeBg;
      this.setAttribute("aria-pressed", tryon.drapeBg ? "true" : "false");
      drawTryon();
    });
  }
  if (mEl.tryonUpload) {
    mEl.tryonUpload.addEventListener("click", function () { el.fileAlbum.click(); });
  }

  function normalizeHex(v) {
    var s = String(v || "").trim();
    if (!/^#/.test(s)) s = "#" + s;
    if (/^#[0-9a-fA-F]{3}$/.test(s)) s = "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : null;
  }

  mEl.pickColor.addEventListener("input", function () {
    matchState.touched = true;
    matchState.hex = this.value.toUpperCase();
    updateMatcher(true);
  });
  mEl.pickHex.addEventListener("input", function () {
    var h = normalizeHex(this.value);
    if (h) { matchState.touched = true; matchState.hex = h; updateMatcher(false); }
  });
  mEl.pickApply.addEventListener("click", function () {
    var h = normalizeHex(mEl.pickHex.value);
    if (!h) { toast("HEX 코드는 #RRGGBB 형식으로 입력해 주세요."); return; }
    matchState.touched = true;
    matchState.hex = h;
    updateMatcher(true);
  });

  mEl.clothFile.addEventListener("change", function () { loadCloth(this.files && this.files[0]); this.value = ""; });
  mEl.clothCapture.addEventListener("change", function () { loadCloth(this.files && this.files[0]); this.value = ""; });
  $("#clothUpload").addEventListener("click", function () { mEl.clothFile.click(); });
  $("#clothCamera").addEventListener("click", function () { mEl.clothCapture.click(); });

  function loadCloth(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || "")) { toast("이미지 파일만 올릴 수 있어요."); return; }
    var objURL = "";
    loadBitmap(file).catch(function () {
      objURL = URL.createObjectURL(file);
      return loadImgEl(objURL);
    }).then(function (src) {
      var max = 900;
      var sc = Math.min(1, max / Math.max(src.width, src.height));
      var w = Math.max(1, Math.round(src.width * sc)), h = Math.max(1, Math.round(src.height * sc));
      var cv = mEl.clothCanvas;
      cv.width = w; cv.height = h;
      var ctx = cv.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(src, 0, 0, w, h);
      if (src.close) { try { src.close(); } catch (e) {} }
      if (objURL) { try { URL.revokeObjectURL(objURL); } catch (e) {} }
      matchState.cloth = { data: ctx.getImageData(0, 0, w, h), w: w, h: h };
      mEl.clothStage.hidden = false;
      mEl.clothPin.hidden = true;
      toast("옷 사진을 눌러 색을 뽑아 보세요.", 2600);
      mEl.clothStage.scrollIntoView({ behavior: "smooth", block: "center" });
    }).catch(function (err) {
      if (window.console && console.warn) console.warn("컬러랩: 옷 사진 오류", err);
      toast("이 사진을 열 수 없어요. JPEG·PNG로 다시 시도해 주세요.", 3200);
    });
  }

  function pickClothColor(e) {
    if (!matchState.cloth) return;
    var cv = mEl.clothCanvas, r = cv.getBoundingClientRect();
    var x = Math.round((e.clientX - r.left) / r.width * cv.width);
    var y = Math.round((e.clientY - r.top) / r.height * cv.height);
    x = clamp(x, 0, cv.width - 1); y = clamp(y, 0, cv.height - 1);
    var d = matchState.cloth.data.data, rad = 4, rs = [], gs = [], bs = [];
    for (var dy = -rad; dy <= rad; dy++) {
      for (var dx = -rad; dx <= rad; dx++) {
        var xx = clamp(x + dx, 0, cv.width - 1), yy = clamp(y + dy, 0, cv.height - 1);
        var i = (yy * cv.width + xx) * 4;
        rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]);
      }
    }
    var hex = toHex(median(rs), median(gs), median(bs));
    matchState.touched = true;
    matchState.hex = hex;
    updateMatcher(true);
    var pin = mEl.clothPin;
    pin.hidden = false;
    pin.style.left = (x / cv.width * 100) + "%";
    pin.style.top = (y / cv.height * 100) + "%";
    pin.style.setProperty("--pin", hex);
  }
  mEl.clothCanvas.addEventListener("click", pickClothColor);

  $("#msSaveDrape").addEventListener("click", function () {
    applyDrape({ name: "고른 색", hex: matchState.hex });
    el.drapeStage.scrollIntoView({ behavior: "smooth", block: "center" });
    toast("고른 색을 드레이프에 적용했어요.", 2400);
  });

  renderMatchFace();
  updateMatcher(false);

  /* ------------------------------------------------------------- misc init */
  $("#year").textContent = new Date().getFullYear();
  selectTab("photo");
  if (!window.isSecureContext && !/^https?:/.test(location.protocol)) {
    // 카메라(getUserMedia)는 https 또는 localhost에서만 동작합니다.
  }

  // 검증용(개인정보 없음): 현재 계산 상태만 노출
  window.__colorLab = {
    state: function () {
      return {
        photoLoaded: state.photoLoaded,
        points: JSON.parse(JSON.stringify(state.points)),
        photoVec: state.photoVec,
        quizVec: state.quizVec,
        result: state.result ? { key: state.result.key, name: state.result.tone.name, conf: state.result.conf } : null,
        drape: state.drape ? state.drape.hex : null,
        autoDebug: state.autoDebug || null,
        faceBox: state.faceBox ? {
          kind: state.faceBox.kind, chinX: Math.round(state.faceBox.chinX), chinY: Math.round(state.faceBox.chinY),
          faceW: Math.round(state.faceBox.faceW), faceH: Math.round(state.faceBox.faceH)
        } : null,
        landmark: { status: MP_LM.status, note: MP_LM.note, geo: MP_LM.geo || null },
        tryon: { style: tryon.style, fitY: tryon.fitY, fitScale: tryon.fitScale, drapeBg: tryon.drapeBg,
          hasPhoto: !!(tryon.img && tryon.img.naturalWidth), canvas: mEl.tryonCanvas ? [mEl.tryonCanvas.width, mEl.tryonCanvas.height] : null },
        match: {
          hex: matchState.hex,
          hasResult: !!state.result,
          score: matchState.result ? matchState.result.score : null,
          num: document.querySelector("#msNum") ? document.querySelector("#msNum").textContent : null
        }
      };
    },
    matchAgainst: matchAgainstTone,
    setStyle: setTryonStyle,
    draw: drawTryon
  };
})();
