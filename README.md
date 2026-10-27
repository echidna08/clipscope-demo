# CLIPSCOPE 데모

유튜브 쇼츠 분석 서비스 **클립스코프**(2026년 10월 22일 종료)의 화면을 백엔드 없이 볼 수 있게 만든 데모예요.
서비스가 마지막으로 수집한 **2026년 10월 22일 21:06(KST)** 데이터를 그대로 찍어 넣었어요.

## 화면

| 랜딩 | 대시보드 |
|---|---|
| ![랜딩 첫 화면](docs/screenshots/01-landing-hero.png) | ![대시보드](docs/screenshots/03-dashboard.jpg) |

| Shorts 300 | 채널 분석 |
|---|---|
| ![Shorts 300 보드](docs/screenshots/04-shorts-300.jpg) | ![채널 분석](docs/screenshots/07-channel-analysis.jpg) |

| 태그별 인기 | 채널 발견 |
|---|---|
| ![태그별 인기](docs/screenshots/05-tag-board.jpg) | ![채널 발견](docs/screenshots/06-discover-channels.jpg) |

| 모바일 랜딩 | 모바일 대시보드 |
|---|---|
| ![모바일 랜딩](docs/screenshots/08-mobile-landing.png) | ![모바일 대시보드](docs/screenshots/09-mobile-dashboard.png) |

랜딩 전체 페이지는 [docs/screenshots/02-landing-full.jpg](docs/screenshots/02-landing-full.jpg)에 있어요.
캡처는 데모를 헤드리스 크롬으로 열어 찍었어요(데스크톱 1440px, 모바일 390px). 일부 채널 프로필 사진은 유튜브에서 주소가 바뀌어 빈칸으로 나와요.

### 주소로 화면 바로 열기
- `/?view=app&tab=dashboard` · `top` · `tags` · `discover` · `explore` · `activity` · `mypage`
- `&shot=1`을 붙이면 하단 데모 안내 띠를 숨겨요(캡처용)

## 실행
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ 에 정적 사이트 생성 (어느 정적 호스팅에나 올릴 수 있음)
```

## 어떻게 동작하나
- `src/demo.js`가 앱보다 먼저 실행돼요.
  - 브라우저 시계를 2026-10-22 21:40(KST)에 고정해서 "N시간 전" 같은 표시가 그날 기준으로 나와요.
  - `/api/*` 요청을 가로채 `public/demo-data/`의 JSON으로 돌려줘요.
- 데모 사용자로 로그인된 상태(Starter 이용권, 내 니치 = 드라마)로 시작해요.
- 화면 아래 검은 띠가 데모라는 걸 알려줘요.

## 데모에서 되는 것
- 랜딩 전체(가속 중 띠, 숨은 채널, 적중 아카이브)
- 대시보드(오늘의 1면, 어제의 신호, 브리핑, 급상승 채널, 주간 리포트)
- Shorts 300 보드, 시간당 증가·가속 배지, 성장 곡선, 날짜별 증가 순위(14일)
- 태그별 인기, 소재 검색(미리 찾아 둔 소재 20개)
- 채널 발견, 채널 분석(미리 분석해 둔 채널 25곳)
- 영상 추적(브라우저에만 저장)

## 데모에서 안 되는 것
- 로그인, 결제, 새 채널 분석, 일본·미국 보드, 메일·알림

## 데이터
- `public/demo-data/`는 서비스 서버에서 10월 22일 마지막 수집 직후 시점으로 시계를 고정해 API 응답을 찍은 거예요. 유튜브 API는 다시 부르지 않았어요.
- 채널 소개글에 있던 이메일 주소 9개는 "(이메일 생략)"으로 가렸어요.
- 데이터는 YouTube Data API로 받은 공개 데이터예요. YouTube API 개발자 정책상 재배포와 장기 보관에 제약이 있으니 **저장소는 비공개로 두고, 공개 사이트로 올리지 않는 걸** 권장해요.
