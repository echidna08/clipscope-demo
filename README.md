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
- 데이터는 YouTube Data API로 받은 공개 데이터예요.


---

## 개발 노트

| 항목 | 내용 |
|---|---|
| 기간 | 2026.03 – 2026.10 |
| 인원 | 1인 개발 |
| 역할 | 기획 · 설계 · 검증 · 배포 · 운영 (코드 작성은 Claude Code) |
| 기술 | Claude Code, React, Vite, Tailwind, shadcn/ui, Recharts, Framer Motion, Flask, SQLite, nginx, Cloudflare Tunnel, YouTube Data API |

**만든 방식**
코드는 Claude Code(AI 에이전트)가 작성했고, 저는 아래 판단과 검증을 맡았습니다.

- 지표 정의: 조회수 총량 대신 시간당 증가량과 가속으로 순위를 매기는 방식을 정했습니다.
- 수집 구조: VPS 정기 수집기와 YouTube API 쿼터 안에서 쿼리를 돌려 쓰는 운영 방식을 정했습니다.
- 데이터 검증: 국가별 보드에 다른 나라 영상이 섞이는 문제와 수익 추정 오차를 직접 찾아 판정 방식과 추정 모델을 바꿨습니다.
- 운영: 7개월간 개발 · 배포 · 운영했고, 이탈 지점을 알기 위한 계측을 추가했으며, 종료 후 백엔드 없는 데모로 보존하기로 했습니다.

**기술 선택**

- 서버: 트래픽이 크지 않을 거라 보고 무료 서버(Oracle Cloud Always Free)를 골랐습니다. 8/9 장애 다음 날 같은 무료 등급의 ARM 4코어 · 24GB 서버로 옮겼습니다.
- Flask · SQLite: 제가 고른 게 아니라 Claude Code가 제안한 구성을 받아들였습니다. 수집과 웹 요청이 같이 쓰므로 WAL 모드로 운영했습니다.
- nginx: 앱 포트는 밖에 열지 않고 nginx만 열어, HTTPS(Let's Encrypt)와 접속 로그를 서버에서 처리했습니다.
- Cloudflare: 처음에는 프록시로 쓰다가, 9/22에 Cloudflare에서 서버로 들어오는 구간에서 522/525 오류가 나서 Cloudflare Tunnel로 바꿨습니다. Claude Code가 선택지를 정리했고, 제가 터널을 골라 적용한 뒤 결과를 확인했습니다.

**해결한 문제**

- **문제:** 랜딩 데이터 캐시(15분)가 만료된 직후 방문이 겹치면 무거운 집계가 요청 수만큼 동시에 돌아 API가 멈춤 (CPU steal 80%대)
  **해결:** 재계산은 하나만 돌리고, 겹친 요청에는 만료된 캐시를 바로 돌려주게 수정. 다음 날 4코어 서버로 이전

- **문제:** 체험 사용자 대부분이 첫날 이후 돌아오지 않았는데, 핵심 화면을 보고 떠난 건지 로그인에서 포기한 건지 알 수 없음
  **해결:** 랜딩 퍼널(체험 버튼 클릭·로그인 창 이탈)과 로그인 사용자의 화면별 사용 기록을 남기는 계측을 추가 — 개인정보 없이, 실패해도 사용 흐름을 막지 않게
- **문제:** 선형 외삽 수익 추정이 신작은 과대, 구작은 과소 추정
  **해결:** 멱법칙 감쇠 모델로 바꿔 영상 나이에 따른 증가 둔화를 반영

자세한 내용: [포트폴리오](https://echidna08.github.io/#/projects/clipscope)
