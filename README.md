# 모아랩 (MOA LAB) — 통합 포털

직접 만든 서비스들을 한곳에 모아 보여 주는 정적 포털입니다. 지금은 **운세연구소**(01), **열린서재**(02), **컬러랩**(03) 세 곳이 연결되어 있고, 새 서비스는 데이터 파일에 한 항목만 더하면 카드와 목차에 자동으로 번호가 붙습니다. 운영자용으로 **관리자 전용 방문자 카운터**(오늘·누적·최근 7일·날짜 조회)가 붙어 있습니다.

**라이브: https://total-portal.github.io/** — 2026-12-07 컬러랩(03) 연결 배포 (GitHub Pages main/root). 컬러랩은 `https://total-portal.github.io/color/` 에서 열립니다.

- 화면 미리보기: `shots/live-pc.png` (1280px 전체), `shots/live-mobile.png` (390px 전체)
- 첫 화면: `shots/live-pc-top.png`, `shots/live-mobile-top.png`
- 로컬 검증본: `shots/portal-pc.png`, `shots/portal-mobile.png`

## 구성

```
index.html                 화면 뼈대 (헤더·히어로·서비스·소개·푸터)
assets/style.css           디자인 (색·타이포·반응형)
assets/app.js              data/services.js를 읽어 카드와 목차를 그림
assets/counter.js          관리자 전용 방문자 카운터 (?admin=키)
assets/og-image.png        카톡·SNS 미리보기 이미지 (1200×630)
data/services.js           ★ 서비스 목록 — 여기만 고치면 됩니다
color/                     컬러랩(03) — index.html + assets (퍼스널컬러 진단)
.nojekyll                  GitHub Pages에서 그대로 올리기
tools/verify.py            PC·모바일 로컬 검증 + 스크린샷 스크립트
tools/verify_counter.py    방문자 카운터 로컬 검증 (가짜 집계 서버)
tools/verify_counter_live.py  방문자 카운터 라이브 검증
tools/verify_admin_mobile_live.py  관리자 모바일 화면 라이브 확인
tools/verify_live.py       라이브 검증 + 스크린샷 스크립트
tools/deploy.py            Git Data API 첫 배포 스크립트 (임시 토큰 필요)
tools/deploy_update.py     바뀐 파일만 올리는 증분 배포 스크립트 (임시 토큰 필요)
tools/make_og.py           OG 이미지 재생성 스크립트
verification.json          마지막 로컬 검증 결과 (레이아웃)
counter-verification.json  마지막 로컬 검증 결과 (방문자 카운터)
counter-live-verification.json  마지막 라이브 검증 결과 (방문자 카운터)
live-verification.json     마지막 라이브 검증 결과
deploy-result.json         마지막 배포 결과 (commit·Pages 상태)
```

화면을 그리는 데는 외부 요청이 없습니다. 폰트는 기기에 있는 Noto/시스템 폰트를 쓰고, 아이콘은 모두 인라인 SVG입니다. 유일한 외부 요청은 **방문자 집계**(`abacus.jasoncameron.dev`)뿐이며, 일반 방문에서 세션당 하루 한 번만 부르고 관리자 접속에서는 부르지 않습니다.

## 미리보기

```bash
cd work/portal-site
python3 -m http.server 8791
# http://127.0.0.1:8791/
```

## 서비스 추가하기

`data/services.js`의 `services` 배열 끝에 객체 하나를 복사해 넣습니다. 준비 중(`status: "soon"`) 카드를 두고 싶다면 배열의 마지막에 `id: "next"` 객체를 다시 추가하면 됩니다(지금은 03번까지 모두 운영 중이라 없습니다).

```js
{
  id: "shorts",                 // 겹치지 않는 짧은 영문 키
  status: "live",               // "live" 운영 중 / "soon" 준비 중
  category: "영상 · 도구",
  title: "새 서비스",
  en: "NEW LAB",
  tagline: "한 줄 소개",
  summary: "카드에 보일 두세 문장 설명.",
  features: ["특징 1", "특징 2", "특징 3", "특징 4"],
  url: "https://example.github.io/",
  urlLabel: "example.github.io",
  accent: "gold",               // "gold" 또는 "jade"
  emblem: "spark"               // "saju" / "book" / "plus" / "spark"
}
```

- 번호(01, 02, 03…)는 **배열 순서대로 자동**으로 붙습니다. 따로 적지 않습니다.
- 첫 화면 목차, 서비스 카드, 상단의 서비스 개수가 모두 함께 갱신됩니다.
- 새 아이콘이 필요하면 `assets/app.js`의 `emblems`에 `이름: '<svg …>'`를 하나 더합니다.
- 준비 중 카드를 다시 두려면 배열 마지막에 `id: "next"`, `status: "soon"` 객체를 추가합니다.

## 이름·색 바꾸기

- **이름**: `index.html`의 `<title>`, `og:site_name`, 헤더/푸터의 `모아랩`·`MOA LAB`, `data/services.js`의 `brand`를 함께 바꿉니다.
- **색**: `assets/style.css` 맨 위 `:root`의 `--forest`, `--gold`, `--paper` 값만 바꾸면 전체 톤이 바뀝니다.
- **미리보기 이미지**: `tools/make_og.py`의 문구·색을 고친 뒤 `python3 tools/make_og.py`로 다시 만듭니다.

## 관리자 방문자 카운터

`https://total-portal.github.io/?admin=키` 로 열면 오른쪽 아래(모바일은 아래쪽 전체 폭)에 방문자 대시보드가 뜹니다. 사주 사이트와 같은 방식입니다. 관리자 키는 이 파일에 적지 않습니다(공개 저장소).

- **일반 주소**: 집계만 하고 화면에는 아무것도 만들지 않습니다(DOM에도 남지 않음). 같은 브라우저 세션에서는 하루 한 번만 `누적`과 `오늘(YYYY-MM-DD)` 카운트를 올립니다.
- **관리자 주소**: 대시보드를 만들고, 그 접속은 집계에서 제외합니다. 키는 소스에 평문으로 두지 않고 SHA-256 해시로 비교합니다.
- **표시 항목**: 오늘 방문자 수 · 누적 총 방문자 수 · 최근 7일 날짜별 표(기록 없는 날은 0명) · 날짜를 골라 조회 · 새로고침(집계 없이 조회만) · 접기/닫기.
- 개인정보는 표시하지 않습니다. 숫자와 날짜뿐입니다.
- 집계 서버가 응답하지 않아도 사이트는 그대로 동작하고 콘솔에 스크립트 오류가 나지 않습니다(전부 try/catch).
- 비활성 탭에서는 자동 갱신(60초)을 멈춥니다.

## 배포 상태 (완료)

`https://total-portal.github.io/` 에서 운영 중입니다. 저장소는 `total-portal/total-portal.github.io`(공개)이며 GitHub Pages가 `main` / root에서 빌드합니다. 배포용 임시 토큰은 커밋 직후 삭제하고 401을 확인했습니다.

2026-12-07 관리자 방문자 카운터를 `main` 커밋 `201c8944`로 올렸습니다(증분 배포: `tools/deploy_update.py`). `index.html`·`assets/style.css`·`assets/counter.js`·`README.md` 라이브 바이트 일치를 확인했습니다.

나중에 내용을 고칠 때는 이 폴더의 파일을 같은 저장소 `main`에 커밋하면 Pages가 자동으로 다시 빌드합니다. (`shots/`, `tools/`는 저장소에 올리지 않아도 됩니다.)

OG 이미지와 canonical은 이미 `https://total-portal.github.io/` 절대 주소로 반영되어 있습니다.

## 검증 결과 — 방문자 카운터 (로컬, 2026-12-07)

`tools/verify_counter.py` — 실제 집계 서버는 건드리지 않고 가짜 서버(Playwright 라우트)로 확인했습니다.

- 일반 1280·390: 대시보드 DOM 없음, `방문자·누적·최근 7일` 문구 0건, 가로 스크롤 0
- 집계: 첫 방문 1회(누적+1·오늘+1), 같은 세션 새로고침은 추가 없음, 새 세션은 다시 1회
- 잘못된 admin 키: 대시보드 없음 + 일반 방문으로 집계
- 관리자: 오늘·누적 값 일치, 최근 7일 7행(0명 포함), 날짜 조회(어제·0명·기록 없는 날 0명), 새로고침은 조회만, 접기/펼치기
- 관리자 접속은 집계 0건, 콘솔·페이지 오류 0, 가로 스크롤 0(1280·390·320)
- 소스에 관리자 키 평문 없음

### 라이브 (2026-12-07, commit `201c8944`)

- `?admin=키` 대시보드 표시 — 오늘·누적 값이 집계 API 값과 일치, 최근 7일 7행, 어제 날짜 조회 일치
- 일반 방문 1회 → 누적·오늘 각 +1, 같은 세션 새로고침은 무증가, 관리자 접속은 집계 요청 0건
- 일반 1280·390: `#mstat` 없음, `방문자·누적·최근 7일` 문구 0건, 가로 스크롤 0, 콘솔 스크립트 오류 0
- 관리자 PC 1280 / 모바일 390 / 320: 패널이 화면 안, 가로 스크롤 0, 페이지 오류 0
- 비고: 아직 방문이 없는 날짜는 집계 API가 404를 돌려주므로 관리자 화면의 콘솔에 네트워크 404가 남습니다(화면 값은 0). 스크립트 오류는 아닙니다.
- 비고: 집계 API는 IP당 10초 30회 제한이라, 검증 중 짧은 시간에 관리자 화면을 여러 번 열면 일부 값이 “—”로 나올 수 있습니다. 일반 방문(2회)은 영향이 없습니다.
- 스크린샷: `shots/live-admin-pc.png`, `live-admin-pc-panel.png`, `live-admin-mobile.png`, `live-admin-mobile-panel.png`, `live-normal-pc.png`

## 검증 결과 (로컬, 2026-12-07)

- 1280 / 1024 / 768 / 390 / 360px: 콘솔 오류 0, 페이지 오류 0, 실패 요청 0, **가로 스크롤 0**
- 카드 3개(운영 2 · 준비 1), 첫 화면 목차 4행, 번호 01–03 자동 표시
- 카드·목차 클릭 → 해당 서비스가 새 창에서 열림 (`unse-lab.github.io/saju/#basic` 확인)
- 운영 중인 두 주소 모두 HTTP 200
- 개인 아이디·실명·지역·연락처 문자열 0건
- 모든 탭 대상 44px 이상

### 라이브 (2026-12-07)

- `https://total-portal.github.io/` HTTP 200 · `assets/*`, `data/services.js`, `og-image.png` 모두 200
- PC 1280px / 모바일 390px: 콘솔 오류 0, 페이지 오류 0, 실패 요청 0, **가로 스크롤 0**
- 카드 3개, 목차 3행, `2개 운영 중 · 1개 준비 중` 정상
- 첫 화면 목차 01 → `unse-lab.github.io/saju/#basic`, 카드 02 → `open-seojae.github.io/` 새 창 이동 확인
- 배포용 임시 토큰 삭제 후 API 401 확인

## 지키는 것

- 개인 아이디·실명·지역·연락처는 화면과 소스에 넣지 않습니다. 연결되는 것은 각 서비스의 공개 주소뿐입니다.
- 입력값은 각 서비스의 브라우저 안에서만 계산되고, 이 포털은 아무것도 수집하지 않습니다.
