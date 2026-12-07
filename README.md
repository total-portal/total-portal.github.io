# 모아랩 (MOA LAB) — 통합 포털

직접 만든 서비스들을 한곳에 모아 보여 주는 정적 포털입니다. 지금은 **운세연구소**와 **열린서재** 두 곳이 연결되어 있고, 새 서비스는 데이터 파일에 한 항목만 더하면 카드와 목차에 자동으로 번호가 붙습니다.

- 화면 미리보기: `shots/portal-pc.png` (1280px 전체), `shots/portal-mobile.png` (390px 전체)
- 첫 화면: `shots/portal-pc-top.png`, `shots/portal-mobile-top.png`

## 구성

```
index.html                 화면 뼈대 (헤더·히어로·서비스·소개·푸터)
assets/style.css           디자인 (색·타이포·반응형)
assets/app.js              data/services.js를 읽어 카드와 목차를 그림
assets/og-image.png        카톡·SNS 미리보기 이미지 (1200×630)
data/services.js           ★ 서비스 목록 — 여기만 고치면 됩니다
.nojekyll                  GitHub Pages에서 그대로 올리기
tools/verify.py            PC·모바일 검증 + 스크린샷 스크립트
tools/make_og.py           OG 이미지 재생성 스크립트
verification.json          마지막 검증 결과
```

외부 요청은 없습니다. 폰트는 기기에 있는 Noto/시스템 폰트를 쓰고, 아이콘은 모두 인라인 SVG입니다.

## 미리보기

```bash
cd work/portal-site
python3 -m http.server 8791
# http://127.0.0.1:8791/
```

## 서비스 추가하기

`data/services.js`의 `services` 배열에서 `id: "next"`(준비 중 카드) **앞에** 객체 하나를 복사해 넣습니다.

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
- 준비 중 카드는 배열의 마지막(`id: "next"`)에 그대로 두면 됩니다.

## 이름·색 바꾸기

- **이름**: `index.html`의 `<title>`, `og:site_name`, 헤더/푸터의 `모아랩`·`MOA LAB`, `data/services.js`의 `brand`를 함께 바꿉니다.
- **색**: `assets/style.css` 맨 위 `:root`의 `--forest`, `--gold`, `--paper` 값만 바꾸면 전체 톤이 바뀝니다.
- **미리보기 이미지**: `tools/make_og.py`의 문구·색을 고친 뒤 `python3 tools/make_og.py`로 다시 만듭니다.

## 배포 (GitHub Pages)

1. 새 GitHub 계정에 `<아이디>.github.io` 이름의 공개 저장소를 만듭니다.
2. 이 폴더에서 **`index.html`, `assets/`, `data/`, `.nojekyll`** 을 저장소 루트에 올립니다. (`shots/`, `tools/`는 올리지 않아도 됩니다.)
3. 저장소 **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`** 로 설정합니다.
4. `https://<아이디>.github.io/` 에서 열립니다.

배포 후 주소가 정해지면 `index.html`의 `og:image`를 절대 주소(`https://<아이디>.github.io/assets/og-image.png`)로 바꾸면 카톡·SNS 미리보기가 확실하게 뜹니다.

## 검증 결과 (로컬, 2026-12-07)

- 1280 / 1024 / 768 / 390 / 360px: 콘솔 오류 0, 페이지 오류 0, 실패 요청 0, **가로 스크롤 0**
- 카드 3개(운영 2 · 준비 1), 첫 화면 목차 4행, 번호 01–03 자동 표시
- 카드·목차 클릭 → 해당 서비스가 새 창에서 열림 (`unse-lab.github.io/saju/#basic` 확인)
- 운영 중인 두 주소 모두 HTTP 200
- 개인 아이디·실명·지역·연락처 문자열 0건
- 모든 탭 대상 44px 이상

## 지키는 것

- 개인 아이디·실명·지역·연락처는 화면과 소스에 넣지 않습니다. 연결되는 것은 각 서비스의 공개 주소뿐입니다.
- 입력값은 각 서비스의 브라우저 안에서만 계산되고, 이 포털은 아무것도 수집하지 않습니다.
