import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll as useScrollProgress, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";
import { WorkspaceSidebar } from "@/components/workspace-sidebar";
import NumberFlow from "@number-flow/react";
import { MenuToggleIcon } from "@/components/ui/menu-toggle-icon";
import { useScroll } from "@/components/ui/use-scroll";
import { upscaleAvatar } from "@/components/ui/connoisseur-stack-interactor";
import { Gauge } from "@/components/ui/gauge";
import {
  Activity,
  BarChart3,
  Bell,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Download,
  ChevronLeft,
  ChevronRight,
  Flame,
  Folder,
  Gem,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  UserRound,
  Minus,
  Play,
  RefreshCw,
  Search,
  Star,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const LEGACY_REGIONS = [
  { code: "KR", label: "한국" },
  { code: "JP", label: "일본" },
  { code: "US", label: "미국" },
];

const REGIONS = [
  { code: "KR", label: "한국", plan: "starter" },
  { code: "JP", label: "일본", plan: "pro" },
  { code: "US", label: "미국", plan: "pro" },
];

const VIDEO_FILTERS = [
  { key: "shorts", label: "쇼츠" },
  { key: "all", label: "전체" },
  { key: "long", label: "일반 영상" },
];

// 주의: 백엔드 TAG_TREND_GROUPS(app.py)와 키워드를 동기화 유지할 것.
// '아이'(아이유·아이돌 오탐), '결말'·'리뷰'(연예 클립 오탐), 'baby'(BABYMONSTER 오탐)처럼
// 다른 단어 안에 부분 문자열로 걸리는 짧은/범용 키워드는 넣지 않는다.
const TOP_TAG_FILTERS = [
  { key: "all", label: "전체", keywords: [] },
  { key: "drama", label: "드라마", keywords: ["드라마", "배우", "연기", "예고", "넷플릭스", "웹드라마"] },
  // AI 양산형 시니어 사연극은 방송 드라마 클립과 니즈가 달라 별도 니치로 분리
  { key: "senior", label: "시니어 사연", keywords: ["시니어드라마", "시니어쇼츠", "시니어", "사연"] },
  { key: "movie", label: "영화", keywords: ["영화", "무비", "명장면", "개봉", "예고편", "movie", "film"] },
  { key: "politics", label: "정치", keywords: ["정치", "대통령", "국회", "의원", "선거", "후보", "정부", "뉴스"] },
  // 애니 = 애니메이션 작품(원피스·나루토류) 클립 — 작품명 키워드로 실제 애니를 잡는다.
  { key: "anime", label: "애니", keywords: ["애니", "애니메이션", "캐릭터", "anime", "animation", "원피스", "나루토", "귀멸", "주술회전", "짱구", "코난", "포켓몬", "드래곤볼", "지브리", "진격의거인", "스파이패밀리", "도라에몽"] },
  // 한국 양산형 사연툰·만화짤(닥터툰류) — "#만화 #애니메이션" 도배로 애니 탭을 점령하던 걸 분리
  { key: "toon", label: "만화·웹툰", keywords: ["만화", "웹툰", "사연툰", "만화짤"] },
  { key: "game", label: "게임", keywords: ["게임", "로블록스", "마인크래프트", "롤", "배그", "game", "roblox", "minecraft"] },
  { key: "kids", label: "키즈", keywords: ["키즈", "어린이", "장난감", "동요", "육아", "유아", "kids", "toys"] },
  { key: "food", label: "먹방", keywords: ["먹방", "요리", "음식", "레시피", "맛집", "food", "recipe", "mukbang"] },
];

const TABS = [
  { key: "dashboard", label: "대시보드", icon: BarChart3 },
  { key: "explore", label: "채널 분석", icon: Search },
  { key: "discover", label: "채널 발견", icon: Gem },
  { key: "top", label: "Shorts 300", icon: Flame },
  { key: "tags", label: "태그별 인기", icon: TrendingUp },
  { key: "activity", label: "내 활동", icon: Folder },
  { key: "mypage", label: "마이페이지", icon: UserRound },
];

const DISCOVER_CATEGORIES = [
  { key: "all", label: "전체" },
  { key: "drama", label: "드라마" },
  { key: "senior", label: "시니어 사연" },
  { key: "politics", label: "정치" },
  { key: "anime", label: "애니" },
  { key: "toon", label: "만화·웹툰" },
  { key: "game", label: "게임" },
  { key: "kids", label: "키즈" },
  { key: "food", label: "먹방" },
  { key: "etc", label: "기타" },
];

const DISCOVER_SUB_RANGES = [
  { key: "all", label: "전체", min: 0, max: Infinity },
  { key: "s1", label: "0~1만", min: 0, max: 10_000 },
  { key: "s2", label: "1만~5만", min: 10_000, max: 50_000 },
  { key: "s3", label: "5만~10만", min: 50_000, max: 100_000 },
  { key: "s4", label: "10만 이상", min: 100_000, max: Infinity },
];

const DISCOVER_SORTS = [
  { key: "score", label: "발견 점수순" },
  { key: "newest", label: "최근 발견순" },
  { key: "ratio", label: "조회/구독 비율순" },
  { key: "avgViews", label: "평균 조회수순" },
  { key: "smallSub", label: "구독자 적은순" },
  { key: "young", label: "신생 채널순" },
];

const PAGE_META = {
  dashboard: {
    title: "대시보드",
    description: "최근 분석과 Shorts 신호를 한 화면에서 확인합니다.",
  },
  explore: {
    title: "채널 분석",
    description: "채널 URL, 핸들, 채널명으로 최근 영상 기반 지표를 확인합니다.",
  },
  discover: {
    title: "채널 발견",
    description: "수집된 Shorts에서 역추적한 채널을 점수·카테고리·구독자 규모로 탐색합니다.",
  },
  top: {
    title: "Shorts 300",
    description: "국가별 쇼츠 후보를 조회수, 태그, 기회 점수 기준으로 탐색합니다.",
  },
  tags: {
    title: "태그별 인기",
    description: "니치(태그)별로 지금 조회수가 높은 최신 Shorts를 한 화면에서 비교합니다.",
  },
  activity: {
    title: "내 활동",
    description: "즐겨찾기, 최근 분석, 메모를 관리합니다.",
  },
  mypage: {
    title: "마이페이지",
    description: "로그인 계정, 이용권, 결제 내역을 확인합니다.",
  },
};

const STORAGE_KEYS = {
  favorites: "ytfinderFavorites",
  favoritesMigrated: "viewpickFavoritesMigrated",
  favoritesOwner: "viewpickFavoritesOwner",
  favoriteMeta: "viewpickFavoriteMeta",
  trackedVideos: "viewpickTrackedVideos",
  recent: "ytfinderRecentAnalyses",
  notes: "ytfinderChannelNotes",
  theme: "viewpickThemeMode",
  lastProvider: "viewpickLastProvider",
  niche: "viewpickNiche",
};

const PAYPLE_ENV = import.meta.env.VITE_PAYPLE_ENV === "live" ? "live" : "test";
const PAYPLE_SCRIPT_SRC = PAYPLE_ENV === "live"
  ? "https://cpay.payple.kr/js/v1/payment.js"
  : "https://democpay.payple.kr/js/v1/payment.js";
// 요금제 매트릭스: 기능 티어(Starter/Pro) × 기간(1/3/12개월).
// 예전엔 기능이 기간(6개월+)에 묶여 있어 "한 달만 쓰고 싶은 JP/US 사용자"와
// "1년 쓰는 KR 전용 사용자"를 둘 다 놓쳤다. 백엔드 PAYPLE_SERVER_PLANS와 동기화 유지.
const PAYPLE_PLANS = {
  "starter-1m": { id: "starter-1m", name: "CLIPSCOPE Starter 1개월", amount: 9900, months: 1, plan: "starter", regions: "한국", monthlyListPrice: 9900 },
  "starter-3m": { id: "starter-3m", name: "CLIPSCOPE Starter 3개월", amount: 26900, months: 3, plan: "starter", regions: "한국", monthlyListPrice: 9900 },
  "starter-12m": { id: "starter-12m", name: "CLIPSCOPE Starter 12개월", amount: 95000, months: 12, plan: "starter", regions: "한국", monthlyListPrice: 9900 },
  // 2026-08-14 인상: pro-1m 19,900→24,900, pro-12m 167,000→199,000 (3m 53,900 동결 = -28%로 주력화).
  // 경쟁사(YTFINDER 29,000/월) 앵커 대비 산정 — 근거는 PRICING 분석(작업요약 8/14).
  // ⚠️ 그로블 상품 정가와 반드시 동기화 — 웹훅이 originalAmount 대조 후 불일치면 발급 거부한다.
  "pro-1m": { id: "pro-1m", name: "CLIPSCOPE Pro 1개월", amount: 24900, months: 1, plan: "pro", regions: "한국, 일본, 미국", monthlyListPrice: 24900 },
  "pro-3m": { id: "pro-3m", name: "CLIPSCOPE Pro 3개월", amount: 53900, months: 3, plan: "pro", regions: "한국, 일본, 미국", monthlyListPrice: 24900 },
  "pro-12m": { id: "pro-12m", name: "CLIPSCOPE Pro 12개월", amount: 199000, months: 12, plan: "pro", regions: "한국, 일본, 미국", monthlyListPrice: 24900 },
};

const PLAN_DURATIONS = [
  { key: "1m", label: "1개월" },
  { key: "3m", label: "3개월" },
  { key: "12m", label: "12개월" },
];

const PLAN_TIER_INFO = {
  starter: {
    title: "Starter",
    tagline: "한국 시장 집중",
    features: ["한국 Shorts 보드 · 조회수 증가 속도 · 가속 배지", "채널 분석 · 기회 점수 · 예상 수익", "매일 아침 내 니치 가속 쇼츠 메일", "날짜별 조회수 증가 순위 14일", "영상 추적 · 즐겨찾기 자동 기록", "7일 이내 미사용 시 전액 환불"],
  },
  pro: {
    title: "Pro",
    tagline: "한국 · 일본 · 미국 3개 시장",
    recommended: true,
    features: ["Starter의 모든 기능", "일본 · 미국 Shorts 보드 · 채널 발견", "CSV 내보내기", "7일 이내 미사용 시 전액 환불"],
  },
};

const SUPPORT_EMAIL = "support@clipscope.co";

const LEGAL_CONTENT = {
  terms: {
    title: "이용약관",
    effectiveDate: "2026년 7월 9일 시행 · 2026년 10월 15일 개정",
    body: [
      ["제1조 (목적)", "본 약관은 CLIPSCOPE 운영자(이하 \"회사\")가 제공하는 CLIPSCOPE 서비스(이하 \"서비스\")의 이용과 관련하여 회사와 이용자의 권리·의무 및 책임 사항을 규정함을 목적으로 합니다."],
      ["제2조 (용어의 정의)", "\"서비스\"란 회사가 제공하는 YouTube 채널·Shorts 분석 웹 서비스를 의미합니다. \"이용자\"란 본 약관에 따라 서비스를 이용하는 자를 말합니다. \"액세스 코드\"란 유료 결제 후 회사가 이용자에게 발급하는 고유 인증 코드를 말합니다. \"계정\"이란 이용자가 Google·Kakao·Naver 등 소셜 로그인으로 서비스에 가입하여 생성한 이용 계정을 의미합니다."],
      ["제3조 (약관의 효력 및 변경)", "본 약관은 서비스 화면에 게시함으로써 효력이 발생합니다. 회사는 관련 법령을 위반하지 않는 범위에서 약관을 개정할 수 있으며, 변경된 약관은 게시 시점부터 효력이 발생합니다. 이용자가 변경된 약관에 동의하지 않는 경우 서비스 이용을 중단하고 이용계약을 해지할 수 있습니다."],
      ["제4조 (서비스의 제공)", "회사는 이용자에게 YouTube 채널 검색·분석, Shorts 후보 조회, 채널 발견, 성장 추이 기록 등의 기능을 제공합니다. 서비스는 연중무휴 24시간 제공함을 원칙으로 하나, 점검·장애·외부 API 장애 등의 사유로 일시 중단될 수 있습니다. 본 서비스는 YouTube Data API v3를 활용하며, 분석 결과(기회 점수, 예상 수익 등)는 참고용으로 정확성·완전성을 보장하지 않습니다."],
      ["제5조 (이용요금 및 결제)", "서비스는 유료로 제공되며, 판매 형태는 기능 티어(Starter·Pro)별 1·3·12개월 기간제 이용권입니다. 결제는 결제대행사(페이플 주식회사)를 통한 카드 결제로 이루어지며, 회사는 카드번호 등 결제수단 정보를 직접 수집·보관하지 않습니다. 이용권은 기간 만료 시 자동 갱신되지 않으며, 계속 이용하려면 재결제가 필요합니다. 평생이용권 등 별도 상품을 다른 채널(예: 네이버 스마트스토어)에서 결제한 경우 해당 채널의 정책 및 본 약관에 따라 이용 가능합니다. 환불 관련 사항은 별도의 환불정책을 따릅니다."],
      ["제6조 (이용자의 의무)", "본 서비스는 만 14세 이상만 이용할 수 있으며, 만 14세 미만 아동은 회원가입 및 서비스 이용을 할 수 없습니다. 이용자는 발급받은 액세스 코드를 제3자에게 양도·판매·공유하지 않아야 합니다. 이용자는 본인 계정 및 액세스 코드의 관리에 책임을 지며, 관리 소홀로 발생한 손해에 대해 회사는 책임지지 않습니다. 이용자는 YouTube API 서비스 약관 및 관련 법령에 위반되는 행위, 서비스의 안정적 운영을 방해하는 행위(어뷰징·우회 접근·리버스 엔지니어링 등), 타인의 권리를 침해하거나 범죄에 이용하는 행위를 하여서는 안 됩니다."],
      ["제7조 (YouTube API 관련 고지)", "본 서비스는 YouTube API Services를 사용하며, 이용자는 본 서비스를 이용함으로써 YouTube 서비스 약관(https://www.youtube.com/t/terms)에 동의한 것으로 간주합니다. Google의 개인정보 수집·이용은 Google 개인정보처리방침(https://policies.google.com/privacy)을 따릅니다. YouTube 채널·영상 데이터는 회사가 자체 인프라를 통해 수집하여 제공하며, 이용자는 별도의 API 키를 입력할 필요가 없습니다. YouTube API로 받은 조회수·구독자 수 등 통계는 수집일로부터 30일이 지나면 삭제합니다."],
      ["제8조 (서비스의 변경 및 중단)", "회사는 서비스의 일부 또는 전부를 운영상·기술상의 필요에 따라 변경할 수 있습니다. 천재지변, 외부 API 정책 변경, 사업 종료 등 불가피한 사유가 발생할 경우 서비스를 종료할 수 있으며, 이 경우 사전에 공지합니다."],
      ["제9조 (면책 조항)", "회사는 YouTube Data API 등 외부 서비스의 장애·정책 변경으로 인한 서비스 중단·데이터 변경에 대해 책임지지 않습니다. 서비스가 제공하는 분석 지표(기회 점수, 발견 점수, 예상 수익 등)는 참고용이며 실제 수익이나 성과를 보장하지 않습니다. 이용자의 고의·과실(계정·액세스 코드 공유 등)로 발생한 손해에 대해 회사는 책임을 지지 않습니다."],
      ["제10조 (준거법 및 관할)", "본 약관은 대한민국 법령에 따라 해석됩니다. 서비스 이용과 관련하여 분쟁이 발생할 경우 민사소송법상의 관할 법원에 소를 제기할 수 있습니다."],
    ],
  },
  privacy: {
    title: "개인정보처리방침",
    effectiveDate: "2026년 7월 9일 시행 · 2026년 10월 15일 개정",
    body: [
      ["제1조 (수집하는 정보)", "회사는 서비스 제공과 인증, 결제 확인, 오류 대응에 필요한 최소한의 정보를 처리합니다. 소셜 로그인(Google·Kakao·Naver) 시 제공되는 식별자, 이름, 이메일, 프로필 이미지를 세션 표시와 계정 식별에 사용할 수 있으며, 이 중 식별자·이름·이메일은 계정 확인과 서비스 안내(무료 체험 종료 예정 안내 등) 발송을 위해 회사 서버에 저장됩니다."],
      ["제2조 (이용 목적)", "수집한 정보는 이용자 식별, 라이선스(액세스 코드) 관리, 결제 확인, 서비스 이용에 관한 고지·안내, 고객 문의 대응, 서비스 개선 목적으로만 이용합니다. 광고성 정보는 이용자가 별도로 수신에 동의한 경우에만 발송합니다."],
      ["제3조 (로컬 저장)", "즐겨찾기, 최근 분석, 메모, 필터 설정 등 이용자 설정 데이터는 이용자의 브라우저(localStorage)에 저장됩니다. 즐겨찾기 채널 목록은 자동 추적 기능 제공을 위해 서버에 동기화될 수 있습니다."],
      ["제4조 (결제 정보)", "카드번호 등 결제수단 정보는 결제대행사(페이플 주식회사)가 직접 처리하며 회사 서버에 저장하지 않습니다."],
      ["제5조 (보유 기간 및 파기)", "회원 정보는 서비스 이용 기간 동안 보유하며, 이용계약 종료(탈퇴) 시 지체 없이 파기합니다. 다만 ① 전자상거래 등에서의 소비자보호에 관한 법률에 따른 계약·결제 기록(5년), 소비자 불만·분쟁 처리 기록(3년) ② 무료 체험 중복 발급 등 부정 이용 방지를 위한 소셜 계정 식별자 및 접속 IP의 해시값(발급일로부터 1년)는 해당 기간 동안 분리하여 보존한 후 파기합니다. 전자적 파일 형태의 정보는 복구할 수 없는 방법으로 영구 삭제하며, 그 외 기록물은 분쇄 또는 소각합니다."],
      ["제6조 (제3자 제공)", "회사는 법령에 근거가 있는 경우를 제외하고 이용자의 개인정보를 제3자에게 제공하지 않습니다."],
      ["제7조 (정보주체의 권리)", `이용자는 언제든지 자신의 개인정보에 대한 열람·정정·삭제·처리정지를 요청할 수 있습니다. 요청은 운영자 이메일(${SUPPORT_EMAIL})로 접수하며, 회사는 접수일로부터 10일 이내에 처리 결과를 통지합니다. 소셜 로그인 연결 해제(탈퇴)를 요청하는 경우 법령상 보존 의무가 있는 정보를 제외한 개인정보를 지체 없이 파기합니다.`],
      ["제8조 (YouTube API 서비스)", "본 서비스는 YouTube API Services를 사용합니다. 서비스에 표시되는 YouTube 채널·영상 정보는 YouTube API로 받은 공개 데이터이며, 회사는 이용자의 YouTube 계정 데이터에 접근하지 않습니다. Google 로그인은 계정 식별에 필요한 이름·이메일·프로필 사진만 요청합니다. YouTube API로 받은 조회수·구독자 수 등 통계는 수집일로부터 30일이 지나면 삭제합니다. 이용자가 서비스에 저장된 본인 관련 데이터의 삭제를 요청하면 7일 이내에 삭제합니다. Google의 개인정보 처리는 Google 개인정보처리방침(https://policies.google.com/privacy)을 따르며, 이용자는 Google 보안 설정 페이지(https://myaccount.google.com/permissions)에서 클립스코프의 Google 계정 접근 권한을 언제든 해제할 수 있습니다. YouTube 서비스 약관: https://www.youtube.com/t/terms"],
      ["제9조 (개인정보 보호책임자 및 문의)", `개인정보 보호책임자: 김민준 (이메일: ${SUPPORT_EMAIL}). 개인정보 처리에 관한 문의, 불만 처리, 피해 구제 등에 관한 사항을 보호책임자에게 요청할 수 있습니다. 침해 신고·상담은 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118)에 문의할 수 있습니다.`],
    ],
  },
  refund: {
    title: "환불정책",
    effectiveDate: "2026년 7월 6일 시행 · 2026년 8월 20일 개정",
    body: [
      ["제1조 (청약철회 권리)", "이용자는 결제일로부터 7일 이내에 청약을 철회할 수 있습니다. 결제 후 서비스를 이용한 경우(단, 사용 일수에 비례한 일할 환불은 제2조에 따름), 결제일로부터 7일을 초과한 경우, 부정사용·약관 위반으로 이용이 정지된 경우에는 「전자상거래 등에서의 소비자보호에 관한 법률」 제17조 제2항에 따라 청약철회가 제한됩니다."],
      ["제2조 (환불 기준)", "① \"미사용\"이란 결제로 발급된 이용권으로 채널 분석 기능을 1회도 실행하지 않은 상태를 말합니다. 보드·차트 등 조회 화면의 열람과 로그인 접속 자체는 사용으로 보지 않으며, 사용 여부는 회사 서버에 기록된 채널 분석 실행 이력을 기준으로 판단합니다. ② 결제 후 7일 이내 + 미사용: 전액 환불. ③ 결제 후 7일 이내 + 사용(채널 분석 1회 이상 실행): 일할 차감 환불 — 환불 금액 = 결제 금액 − (1일 이용료 × 사용 일수) − 결제 수수료. 1일 이용료 = 결제 금액 ÷ 약정 기간(일수), 사용 일수 = 결제일부터 환불 신청일까지의 경과 일수(1일 미만은 1일로 봅니다). ④ 결제 후 7일 초과: 환불 불가. 단, 회사의 귀책사유로 서비스 이용이 불가능한 경우는 별도 협의합니다."],
      ["제3조 (환불 신청 방법)", `이메일(${SUPPORT_EMAIL})로 신청하며, 결제일·주문번호·환불 사유를 함께 보내주세요. 회사는 신청 접수일로부터 영업일 3일 이내 처리 결과를 회신합니다.`],
      ["제4조 (환불 처리)", "환불은 결제 시 사용한 동일한 결제수단으로 처리됩니다(카드 결제 취소). 카드사 정책에 따라 실제 환불 반영까지 영업일 3~7일이 소요될 수 있습니다. 회사는 환불 처리 완료 후 이용자에게 이메일로 통지합니다."],
      ["제5조 (면책)", "천재지변, 외부 API(YouTube Data API 등) 정책 변경 또는 장애로 인한 서비스 중단, 이용자의 고의·과실(액세스 코드 공유, 약관 위반 등), 이미 환불 처리된 결제분의 재요청에 대해서는 회사가 환불 의무를 부담하지 않습니다."],
      ["제6조 (분쟁 해결)", "환불 관련 분쟁은 우선 회사와 이용자 간 협의로 해결하며, 협의가 어려운 경우 「전자상거래 등에서의 소비자보호에 관한 법률」 및 관련 법령에 따라 해결합니다."],
    ],
  },
};

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "") || fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function fmtNumber(value) {
  return Number(value || 0).toLocaleString("ko-KR");
}

function fmtCompact(value) {
  return Intl.NumberFormat("ko-KR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value || 0));
}

function fmtWon(value) {
  return `${fmtNumber(value)}원`;
}

function fmtManWon(value) {
  const number = Number(value || 0);
  if (number >= 10000) return `${(number / 10000).toFixed(number >= 100000 ? 0 : 1)}만원`;
  return fmtWon(number);
}

// 수익은 단일 숫자가 아니라 범위로 보여줘야 정직하다. RPM 저·평균·고 = 1000뷰당
// 20·50·100원이라, 평균값만 있는 경우 0.4~2배가 보수~낙관 구간이 된다.
function fmtWonRange(low, high) {
  const lo = Math.round(Number(low || 0));
  const hi = Math.round(Number(high || 0));
  if (hi <= 0) return "";
  return `${fmtManWon(lo)}~${fmtManWon(hi)}`;
}
function midToRange(mid) {
  const m = Number(mid || 0);
  return m > 0 ? fmtWonRange(m * 0.4, m * 2) : "";
}
// 수익 추정 근거 — 화면 곳곳의 툴팁에서 재사용해 문구를 한 곳에서 관리한다.
const REVENUE_BASIS_NOTE =
  "보수적~낙관 RPM(1천뷰당 20·50·100원) 범위로 추정한 값입니다. 니치·시즌에 따라 편차가 크며, 채널 수익창출 여부와 무관한 조회수 기반 참고치입니다.";
// AI 양산형 장르(시니어 사연극 등)는 YouTube 수익화 정책상 수익이 제한될 수 있어
// 조회수 기반 추정치가 과대평가일 수 있다 — 해당 장르 영상·탭에서 함께 안내한다.
const MASS_PRODUCED_REVENUE_NOTE =
  "시니어 사연극 등 AI 양산형 장르는 YouTube 수익화 정책(반복적·대량생산 콘텐츠 제한)에 걸릴 수 있어, 조회수 기반 추정치가 과대평가일 수 있고 실제 수익은 이보다 낮거나 0일 수 있습니다.";

function fmtDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds || 0)));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return min > 0 ? `${min}분 ${sec}초` : `${sec}초`;
}

function fmtDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" });
}

function gradeTone(score) {
  if (score >= 90) return "text-[var(--vp-positive)]";
  if (score >= 75) return "text-[var(--vp-accent)]";
  if (score >= 55) return "text-[var(--vp-text)]";
  return "text-[var(--vp-muted-text)]";
}

function normalizeSearchText(value) {
  return String(value || "").toLowerCase().replace(/\s+/g, "");
}

// 랜딩 퍼널 계측. 체험 CTA와 로그인 모달은 전부 클라이언트에서 끝나 서버 요청이 없어서,
// 방문자가 "읽다가 나갔는지" "버튼을 눌렀는데 로그인에서 포기했는지" 구분할 수 없었다.
// 실패는 삼킨다 — 계측이 사용자 흐름을 막으면 안 된다. 개인정보는 보내지 않는다.
// 로그인 사용자 기능 사용 계측 — 서버가 user_key를 붙여 "누가 어떤 화면을 봤는지" 남긴다.
// 체험자 대부분이 첫날 이후 안 돌아오는데 핵심 화면을 보고 떠난 건지 구분이 안 돼 추가(2026-10-02).
function trackUsage(event, detail = "") {
  try {
    fetch("/api/usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, detail }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // 계측 실패는 무시
  }
}

function trackFunnel(event, detail = "") {
  try {
    fetch("/api/funnel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, detail }),
      keepalive: true, // 클릭 직후 페이지가 바뀌어도 전송이 끊기지 않게
    }).catch(() => {});
  } catch {
    // 계측 실패는 무시
  }
}

// 대시보드 브리핑처럼 마운트 직후 한 번만 부르는 요청은, 한 번 실패하면 재시도가 없어
// 빈 화면이 "데이터 없음"처럼 굳어버린다. 네트워크 오류·5xx·로그인 직후의 일시적 403은
// 잠깐 뒤 다시 부르면 대부분 풀리므로 짧은 백오프로 몇 번 더 시도한다.
// (권한이 실제로 없어 계속 403이면 시도 횟수만큼만 쓰고 멈춘다.)
async function fetchJsonRetry(url, { attempts = 3, delayMs = 1200, signal } = {}) {
  let lastError = null;
  for (let i = 0; i < attempts; i += 1) {
    if (signal?.aborted) return null;
    try {
      const response = await fetch(url, { signal });
      if (response.ok) return await response.json();
      // 4xx 중 403만 재시도 대상 — 나머지 클라이언트 오류는 다시 불러도 같다.
      if (response.status !== 403 && response.status < 500) {
        throw new Error(`HTTP ${response.status}`);
      }
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (error?.name === "AbortError") return null;
      lastError = error;
    }
    if (i < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs * (i + 1)));
    }
  }
  throw lastError || new Error("요청에 실패했습니다.");
}

function matchesTagKeywords(video, tagKey) {
  const tag = TOP_TAG_FILTERS.find((item) => item.key === tagKey);
  if (!tag || !tag.keywords.length) return false;
  // 제목만 검사한다. 채널명까지 보면 "심쿵무비"(드라마 클립 채널) 같은 채널의
  // 모든 영상이 영화로 잡히는 식의 계통적 오분류가 생긴다(백엔드 온도계도 제목만 검사).
  const haystack = normalizeSearchText(video.title || "");
  return tag.keywords.some((keyword) => haystack.includes(normalizeSearchText(keyword)));
}

// YouTube 공식 카테고리: 1=영화/애니, 10=음악, 20=게임, 25=뉴스/정치.
// 수집 시 저장된 공식 분류를 1차 근거로, 제목 키워드를 보조로 쓴다.
// categoryId가 비어 있으면(구버전 수집분) 키워드만으로 판정 — 백필이 곧 채운다.
function matchesTopTag(video, tagKey) {
  if (!tagKey || tagKey === "all") return true;
  const cat = String(video.categoryId || "");
  const kw = (key) => matchesTagKeywords(video, key);

  if (tagKey === "game") return cat === "20" || (cat !== "10" && kw("game"));
  if (tagKey === "politics") return cat === "25" || (cat !== "20" && cat !== "10" && kw("politics"));
  if (tagKey === "kids") return video.madeForKids === true || (cat !== "20" && cat !== "25" && kw("kids"));
  if (tagKey === "toon") return cat !== "20" && cat !== "10" && kw("toon");
  if (tagKey === "anime") {
    if (kw("toon")) return false; // 사연툰의 "#만화 #애니메이션" 도배 차단
    return (cat === "1" && kw("anime")) || (cat !== "20" && kw("anime"));
  }
  if (tagKey === "movie") {
    if (cat === "20" || cat === "10" || cat === "25") return false; // 게임 매드무비·뮤비·뉴스 오탐 차단
    if (cat === "1" && !kw("anime")) return true; // 공식 영화/애니 분류 + 애니 신호 없음 → 영화
    return kw("movie");
  }
  if (tagKey === "senior") return cat !== "20" && cat !== "10" && kw("senior");
  if (tagKey === "drama") {
    if (cat === "20" || cat === "10") return false;
    // "#시니어드라마"가 '드라마' 부분 문자열로 걸리므로 시니어 사연극은 제외
    return kw("drama") && !kw("senior");
  }
  if (tagKey === "food") return cat !== "20" && kw("food");
  return kw(tagKey);
}

function App() {
  const introRef = useRef(null);
  const featuresRef = useRef(null);
  const pricingRef = useRef(null);
  const loginRef = useRef(null);
  const faqRef = useRef(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [viewMode, setViewMode] = useState("landing");
  const [hasKey, setHasKey] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  // 만료된 이용권 정보 — 만료 사용자에게 403 대신 "왜 막혔고 어떻게 푸는지"를 보여준다.
  const [expiredAccess, setExpiredAccess] = useState(null);
  const [hasAccessCodesConfigured, setHasAccessCodesConfigured] = useState(false);
  const [accessPlan, setAccessPlan] = useState("none");
  // 무료 보기(2026-10-14): 로그인했지만 이용권이 없는 계정. 서버가 조회수 총량 순위만 한 회차 늦게 내준다.
  const [freeTier, setFreeTier] = useState(false);
  const [previewFree, setPreviewFree] = useState(false);
  const [topMeta, setTopMeta] = useState(null);
  const [accessInfo, setAccessInfo] = useState({ kind: null, expiresAt: null, dailyLimit: null, dailyUsed: 0 });
  const [socialUser, setSocialUser] = useState(null);
  // OAuth 복귀 후 자동 체험 시작 대기 플래그 (랜딩 CTA "3일 무료 체험 시작"의 1클릭 이행)
  const [autoTrialPending, setAutoTrialPending] = useState(false);
  // 로그인은 됐는데 이용권이 없는 상태에서 체험 자동 발급을 한 페이지 로드당 1회만 시도한다.
  const autoTrialTriedRef = useRef(false);
  // 결제 페이지 등에서 로그인하러 온 경우의 복귀 목적지(/purchase/login이 ?next=로 넘김).
  // 인앱→크롬 핸드오프에서도 살아남도록 세션이 아니라 URL로 끌고 다닌다.
  const loginNextRef = useRef("");
  // 안드로이드 인앱에서 로그인을 크롬으로 넘긴 뒤의 상태. 인앱 화면은 그대로 남아 있으므로
  // "크롬에서 진행 중, 거기서 계속하라"를 보여줘야 한다 — 9/18·9/20 실측에서 넘어간 뒤
  // 스레드로 돌아온 사람이 로그아웃 상태를 보고 다시 로그인을 시도했다.
  const [handoffProvider, setHandoffProvider] = useState("");
  const handoffUrlRef = useRef("");
  // 크롬 쪽: 핸드오프로 로그인이 끝난 직후 1회 "여기서 계속하라" 안내
  const [handoffNotice, setHandoffNotice] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  // 서버에 키가 설정된 로그인 제공자만 버튼으로 노출한다.
  const [authProviders, setAuthProviders] = useState(["google", "kakao", "naver"]);
  const lastProvider = socialUser?.provider || localStorage.getItem(STORAGE_KEYS.lastProvider) || "";
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginReason, setLoginReason] = useState("login");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [accessCodeInput, setAccessCodeInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [savingAccess, setSavingAccess] = useState(false);
  const [globalError, setGlobalError] = useState("");
  // /terms · /privacy · /refund 직접 주소로 들어오면 해당 문서를 바로 연다 (YouTube API 감사 양식은 직접 링크를 요구한다, 2026-10-15)
  const [legalView, setLegalView] = useState(() => {
    if (typeof window === "undefined") return "";
    const key = window.location.pathname.replace(/^\/+|\/+$/g, "");
    return ["terms", "privacy", "refund"].includes(key) ? key : "";
  });
  // 흰 바탕 고정(2026-10-10 사용자 결정: 타블로이드 작업용 판은 종이 흰색 한 벌). 예전 localStorage의 dark 값은 무시한다.
  const [theme] = useState("light");
  // 내 니치 — 1면·브리핑을 이 기준으로 재배열. ""=아직 안 물어봄, "none"=아직 없음. 서버(user_state.niche)가 소스, 로컬은 캐시 (2026-10-10 개인화)
  const [niche, setNiche] = useState(() => String(readStorage(STORAGE_KEYS.niche, "") || ""));
  const [nichePickerOpen, setNichePickerOpen] = useState(false);
  // 체험 만료 1문항 설문 — 만료된 계정이 다시 들어왔을 때 한 번. null=아직 조회 전 (2026-10-10)
  const [trialSurvey, setTrialSurvey] = useState(null);
  const surveyPreview = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("survey") === "preview";
  useEffect(() => {
    if (!socialUser || !(expiredAccess?.kind === "trial" || surveyPreview)) return;
    let cancelled = false;
    fetch("/api/trial-survey")
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled && payload) setTrialSurvey(payload);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [socialUser, expiredAccess, surveyPreview]);
  // ?survey=preview 로 들어온 운영자는 랜딩을 거치지 않고 바로 앱으로 — 카드가 앱 안에서만 그려져서 "안 보인다"가 됐다 (2026-10-11)
  useEffect(() => {
    // canUseService는 아래쪽에서 선언되는 파생값이라 여기선 원재료(hasKey·hasAccess)로 본다
    if (surveyPreview && isAdminUser && configLoaded && hasKey && hasAccess && viewMode === "landing") enterApp("dashboard");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surveyPreview, isAdminUser, configLoaded, hasKey, hasAccess, viewMode]);
  async function submitTrialSurvey(answer, note) {
    try {
      const response = await fetch("/api/trial-survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer, note }),
      });
      if (!response.ok) return false;
      setTrialSurvey({ answered: true, answer });
      return true;
    } catch {
      return false;
    }
  }
  const [userStateLoaded, setUserStateLoaded] = useState(false);
  const [quotaUsage, setQuotaUsage] = useState(null);

  const [topRegion, setTopRegion] = useState("KR");
  const [topFilter, setTopFilter] = useState("shorts");
  const [topTag, setTopTag] = useState("all");
  const [topVideos, setTopVideos] = useState([]);
  // 시니어 사연극 제외 토글 — 순위 무결성을 위해 기본은 포함, 제외는 사용자 선택(opt-in)
  const [excludeSenior, setExcludeSenior] = useState(() => readStorage("viewpickExcludeSenior", false));
  const [topUpdatedAt, setTopUpdatedAt] = useState("");
  const [topLoading, setTopLoading] = useState(false);
  const [topError, setTopError] = useState("");
  const [topNotice, setTopNotice] = useState("");
  const topPollRef = useRef(0); // 백그라운드 수집 폴링 취소 토큰(새 로드가 시작되면 이전 폴링은 멈춘다)

  const [query, setQuery] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [favorites, setFavorites] = useState(() => readStorage(STORAGE_KEYS.favorites, []));
  // 즐겨찾기 채널의 표시용 메타(제목·썸네일). 서버에서 받아 저장 — 분석 이력이 없는
  // 기기에서도 즐겨찾기 카드를 그릴 수 있게 하는 폴백 소스.
  const [favoriteMeta, setFavoriteMeta] = useState(() => readStorage(STORAGE_KEYS.favoriteMeta, {}));
  const [recent, setRecent] = useState(() => readStorage(STORAGE_KEYS.recent, []));
  const [notes, setNotes] = useState(() => readStorage(STORAGE_KEYS.notes, {}));
  const [trackedVideos, setTrackedVideos] = useState(() => readStorage(STORAGE_KEYS.trackedVideos, []));
  // 서버 동기화(POST)가 끝난 뒤에만 대시보드가 GET하도록 순서를 보장하는 틱.
  const [trackedSyncTick, setTrackedSyncTick] = useState(0);

  useEffect(() => {
    refreshConfig();
  }, []);

  // 퍼널 시작점. (요금제 섹션 노출은 섹션을 소유한 LandingPage에서 관찰한다 —
  // 여기서 pricingRef를 보면 App 마운트 시점에 아직 비어 있어 관찰자가 안 붙는다.)
  useEffect(() => {
    trackFunnel("landing_view");
  }, []);

  async function refreshConfig() {
    try {
      const response = await fetch("/api/config");
      const data = await response.json();
      setHasKey(Boolean(data.hasKey));
      setHasAccess(Boolean(data.hasAccess));
      setExpiredAccess(data.expiredAccess || null);
      setAccessPlan(data.accessPlan || "none");
      setFreeTier(Boolean(data.freeTier));
      setPreviewFree(Boolean(data.previewFree));
      setHasAccessCodesConfigured(Boolean(data.hasAccessCodesConfigured));
      setAccessInfo({
        kind: data.accessKind || null,
        expiresAt: data.accessExpiresAt || null,
        dailyLimit: data.accessDailyLimit ?? null,
        dailyUsed: data.accessDailyUsed || 0,
      });
      if (data.hasKey && data.hasAccess) fetchQuotaUsage();
    } catch {
      setGlobalError("설정을 불러오지 못했습니다.");
    } finally {
      // 자동 체험 이펙트가 bound 라이선스 복원(hasAccess)까지 기다렸다 판단하게 한다.
      setConfigLoaded(true);
    }
  }

  useEffect(() => {
    async function loadSocialUser() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();
        if (response.ok) {
          setSocialUser(data.user || null);
          setIsAdminUser(Boolean(data.isAdmin));
          if (Array.isArray(data.providers)) setAuthProviders(data.providers);
          // 같은 브라우저를 다른 계정이 쓰던 경우, 이전 계정의 로컬 개인 데이터
          // (즐겨찾기·최근 분석·메모·추적 영상 등)가 새 계정에 보이지 않게 전부 비운다.
          // 즐겨찾기는 서버(user_favorites)에서 계정별로 다시 로드된다.
          if (data.user) {
            const ownerKey = `${data.user.provider}:${data.user.id}`;
            const prevOwner = localStorage.getItem(STORAGE_KEYS.favoritesOwner) || "";
            if (prevOwner && prevOwner !== ownerKey) {
              setFavorites([]);
              setFavoriteMeta({});
              setRecent([]);
              setNotes({});
              setTrackedVideos([]);
              [
                STORAGE_KEYS.favorites, STORAGE_KEYS.favoriteMeta, STORAGE_KEYS.recent,
                STORAGE_KEYS.notes, STORAGE_KEYS.trackedVideos,
                "viewpickMyChannel", "viewpickCompare", "viewpickNotifiedVideos",
              ].forEach((key) => localStorage.removeItem(key));
            }
            localStorage.setItem(STORAGE_KEYS.favoritesOwner, ownerKey);
          }
          // 체험 목적으로 소셜 로그인을 시작했던 경우(startSocialLogin에서 기록),
          // OAuth 복귀를 감지해 자동 체험 시작을 예약한다. 실행은 별도 이펙트에서 —
          // 여기서 startFreeTrial을 직접 부르면 stale closure로 모달이 다시 열린다.
          if (data.user) {
            const pendingTrial = readStorage("viewpickPendingTrial", 0);
            localStorage.removeItem("viewpickPendingTrial");
            if (pendingTrial && Date.now() - pendingTrial < 30 * 60 * 1000) {
              setAutoTrialPending(true);
            }
            // 인앱→크롬 핸드오프로 로그인한 직후라면 1회만 "여기서 계속하라"를 띄운다
            try {
              if (sessionStorage.getItem("viewpickHandoffLogin") === "1") {
                sessionStorage.removeItem("viewpickHandoffLogin");
                setHandoffNotice(true);
              }
            } catch {
              /* 무시 */
            }
          }
          // 앱 화면에서 새로고침한 경우(히스토리에 앱 진입 기록이 남음) 로그인이
          // 확인되면 랜딩 대신 앱 화면을 복원한다. 비로그인은 랜딩 유지.
          if (data.user && window.history.state?.view === "app") {
            setViewMode("app");
            // 새로고침 전에 보던 탭까지 복원
            if (window.history.state?.tab) setActiveTab(window.history.state.tab);
          }
          // 그로블 결제로 자동 발급된 라이선스가 있으면 계정에 바로 등록한다.
          // 결제 후 사이트로 돌아와 새로고침하는 것만으로 이용권이 붙는다.
          if (data.user) {
            try {
              const claimResponse = await fetch("/api/groble/claim");
              const claim = await claimResponse.json();
              if (claimResponse.ok && claim.licenseCode) {
                const applyResponse = await fetch("/api/access-code", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ accessCode: claim.licenseCode }),
                });
                const applied = await applyResponse.json();
                if (applyResponse.ok) {
                  setHasAccess(true);
                  setAccessPlan(applied.accessPlan || "starter");
                  setAccessInfo({
                    kind: applied.accessKind || "subscription",
                    expiresAt: applied.accessExpiresAt || null,
                    dailyLimit: applied.accessDailyLimit ?? null,
                    dailyUsed: 0,
                  });
                }
              }
            } catch {
              // 클레임 실패는 치명적이지 않다 — 다음 로그인/새로고침에서 재시도된다.
            }
          }
        }
      } catch {
        setSocialUser(null);
      }
    }
    loadSocialUser();
  }, []);

  useEffect(() => {
    if (socialUser?.provider) localStorage.setItem(STORAGE_KEYS.lastProvider, socialUser.provider);
  }, [socialUser]);

  useEffect(() => {
    // 뒤로가기/앞으로가기 시 랜딩↔앱 뷰와 탭을 히스토리 상태에 맞춘다.
    function handlePopState(event) {
      const state = event.state || {};
      setViewMode(state.view === "app" ? "app" : "landing");
      if (state.view === "app" && state.tab) setActiveTab(state.tab);
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    // 탭 전환을 히스토리에 기록 — 어느 탭에서든 뒤로가기가 랜딩 이탈이 아니라
    // 이전 탭 복귀가 된다. popstate로 복원된 경우(state가 이미 일치)는 중복 push 방지.
    if (viewMode !== "app") return;
    const state = window.history.state || {};
    if (state.view === "app" && state.tab === activeTab) return;
    window.history.pushState({ view: "app", tab: activeTab }, "");
  }, [activeTab, viewMode]);

  // 앱 → 랜딩 복귀 후 새로고침하면 대시보드로 가던 버그(2026-08-15 사용자 제보):
  // 히스토리 state에 {view:"app"}이 남아, 로그인 복원 로직이 "앱에서 새로고침"으로 오판했다.
  // ⚠️ 반드시 "실제 앱→랜딩 전환"에서만 정정해야 한다 — viewMode==="landing" 조건만 걸면
  // 첫 마운트(초기값 landing)에서도 실행돼, 앱 새로고침 복원이 auth 확인 전에 지워진다.
  const prevViewModeRef = useRef(viewMode);
  useEffect(() => {
    const prev = prevViewModeRef.current;
    prevViewModeRef.current = viewMode;
    if (prev === "app" && viewMode === "landing" && window.history.state?.view === "app") {
      // 현재 히스토리 엔트리만 정정 — 스택은 유지되므로 뒤로가기의 앱 탭 복귀(popstate)는 그대로
      window.history.replaceState({ view: "landing" }, "", window.location.pathname + window.location.search);
    }
  }, [viewMode]);

  useEffect(() => {
    // 결제 페이지에서 비로그인으로 넘어온 경우(/purchase/login → /?login=1) 로그인 모달을 바로 연다.
    const params = new URLSearchParams(window.location.search);
    const login = params.get("login");
    if (login === "1") {
      setLoginReason("purchase");
      const next = params.get("next") || "";
      if (next.startsWith("/") && !next.startsWith("//")) loginNextRef.current = next;
      setLoginModalOpen(true);
      window.history.replaceState(window.history.state, "", "/");
      return;
    }
    // 안드로이드 인앱 브라우저에서 크롬으로 넘어온 로그인(startSocialLogin 참고) — 모달을 다시
    // 거치지 않고 고른 제공자로 바로 OAuth를 시작한다. 복귀 URL은 /?auth=success라 재진입 루프 없음.
    // 이미 로그인된 크롬이면 제공자 세션이 있어 화면 없이 바로 돌아온다.
    if (login === "google" || login === "kakao" || login === "naver") {
      if (params.get("trial") === "1") writeStorage("viewpickPendingTrial", Date.now());
      // 핸드오프로 온 로그인임을 같은 탭에만 남긴다 — OAuth 복귀 후 "이 브라우저에서 계속" 안내용
      try {
        sessionStorage.setItem("viewpickHandoffLogin", "1");
      } catch {
        /* 저장 불가 환경이면 안내만 빠진다 */
      }
      const next = params.get("next") || "";
      const carry = next.startsWith("/") && !next.startsWith("//") ? `?next=${encodeURIComponent(next)}` : "";
      window.location.replace(`/api/auth/${login}/start${carry}`);
    }
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.favorites, favorites);
  }, [favorites]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.favoriteMeta, favoriteMeta);
  }, [favoriteMeta]);

  // 계정(또는 코드) 단위 즐겨찾기를 서버에서 불러와 기기 간 목록을 일치시킨다.
  // 최초 1회는 기존 로컬 즐겨찾기를 서버로 흡수(유실 방지), 이후로는 서버가 소스 오브 트루스라
  // 한 기기에서 해제하면 다른 기기에도 반영된다.
  const favoritesLoadedRef = useRef(false);
  const userStateLoadedRef = useRef(false);

  // 최근 분석·메모·추적 영상을 계정 단위로 서버 동기화 — 기기·브라우저가 바뀌어도 따라온다.
  // 즐겨찾기와 같은 규칙: 로드 성공 전에는 저장(업로드)을 열지 않아 로컬이 서버를 덮는 사고를 막는다.
  useEffect(() => {
    if (!hasAccess) {
      userStateLoadedRef.current = false;
      return;
    }
    if (userStateLoadedRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/user-state");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data.synced) return;
        // 서버 우선 병합: 서버가 동기화 소스, 로컬엔 아직 안 올라간 항목만 보충한다.
        setRecent((local) => {
          const merged = [...(data.recent || [])];
          local.forEach((item) => {
            if (!merged.some((entry) => entry.channelId === item.channelId)) merged.push(item);
          });
          return merged.slice(0, 12);
        });
        setNotes((local) => ({ ...local, ...(data.notes || {}) }));
        if (typeof data.niche === "string" && data.niche) setNiche(data.niche);
        setTrackedVideos((local) => {
          const merged = [...(data.trackedVideos || [])];
          local.forEach((item) => {
            if (!merged.some((entry) => entry.videoId === item.videoId)) merged.push(item);
          });
          return merged;
        });
        if (!cancelled) {
          userStateLoadedRef.current = true;
          setUserStateLoaded(true);
        }
      } catch {
        /* 실패 시 로컬 유지 — loadedRef를 세우지 않아 업로드도 보류 */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasAccess]);

  useEffect(() => {
    if (!hasAccess || !userStateLoadedRef.current) return;
    fetch("/api/user-state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recent, notes, trackedVideos, niche }),
    }).catch(() => {});
  }, [recent, notes, trackedVideos, niche, hasAccess]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.niche, niche);
  }, [niche]);
  useEffect(() => {
    if (!hasAccess) {
      favoritesLoadedRef.current = false;
      return;
    }
    if (favoritesLoadedRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        // 주의: 로드가 실패하면 loadedRef를 세우지 않는다 — 실패를 '로드 완료'로 치면
        // 아래 저장 이펙트가 로컬 목록(이전 계정 것일 수 있음)을 서버에 업로드해버린다.
        const res = await fetch("/api/favorites");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data.synced) return;
        const serverChannels = (data.channels || []).filter((c) => c.channelId);
        const serverIds = serverChannels.map((c) => c.channelId);
        // 서버가 준 제목·썸네일을 저장 — 이 기기에서 분석한 적 없는 채널도 카드로 그릴 수 있게.
        setFavoriteMeta((prev) => {
          const next = { ...prev };
          serverChannels.forEach((c) => {
            next[c.channelId] = {
              title: c.title || next[c.channelId]?.title || "",
              thumbnail: c.thumbnail || next[c.channelId]?.thumbnail || "",
            };
          });
          return next;
        });
        setFavorites((local) => {
          // 로컬 목록의 주인 확인 — 같은 브라우저에서 다른 계정으로 로그인하면
          // 이전 계정의 로컬 즐겨찾기를 흡수하지 않는다(계정 간 목록 유출 방지).
          const ownerKey = socialUser ? `${socialUser.provider}:${socialUser.id}` : "";
          const prevOwner = localStorage.getItem(STORAGE_KEYS.favoritesOwner) || "";
          const sameOwner = prevOwner === ownerKey;
          localStorage.setItem(STORAGE_KEYS.favoritesOwner, ownerKey);
          const migrated = localStorage.getItem(STORAGE_KEYS.favoritesMigrated);
          localStorage.setItem(STORAGE_KEYS.favoritesMigrated, "1");
          if (!sameOwner) return serverIds; // 남의 로컬 목록은 버리고 서버 목록만
          // 서버에 목록이 있으면 무조건 반영(로컬과 합집합) — "서버엔 있는데 화면은 빈" 상태를 원천 차단.
          if (serverIds.length) return Array.from(new Set([...serverIds, ...local]));
          // 서버가 비었을 때: 아직 이관 전이면 로컬을 살려 올리고, 이미 이관됐다면 사용자가 비운 것.
          return migrated ? [] : local;
        });
        if (!cancelled) favoritesLoadedRef.current = true; // 성공했을 때만 저장 이펙트를 연다
      } catch {
        /* 네트워크 실패 시 로컬 유지 — loadedRef를 세우지 않아 서버 업로드도 보류된다 */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasAccess]);

  // 즐겨찾기 변경을 서버에 저장 — 다른 기기에서도 같은 목록이 뜨고, 수집기가 매일 스냅샷을 쌓는다.
  // 서버 로드가 끝난 뒤에만 저장해 초기 상태로 서버를 덮어쓰는 사고를 막는다.
  useEffect(() => {
    if (!hasAccess || !favoritesLoadedRef.current) return;
    const channels = favorites.map((channelId) => {
      const known = recent.find((item) => item.channelId === channelId);
      return { channelId, title: known?.title || "" };
    });
    fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channels }),
    }).catch(() => {});
  }, [favorites, hasAccess]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.trackedVideos, trackedVideos);
  }, [trackedVideos]);

  // 추적 영상을 서버에 동기화 — 수집기가 12시간마다 스냅샷을 대신 쌓아 성장 곡선을 이어간다.
  useEffect(() => {
    if (!hasAccess) return;
    fetch("/api/tracked-videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videos: trackedVideos }),
    })
      .then(() => setTrackedSyncTick((tick) => tick + 1))
      .catch(() => {});
  }, [trackedVideos, hasAccess]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.recent, recent);
  }, [recent]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notes, notes);
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    // 브라우저 크롬(모바일 주소창 색·네이티브 스크롤바·폼 컨트롤)도 테마를 따라가게.
    // 예전엔 index.html의 theme-color가 다크 값으로 고정돼 라이트 모드에서 주소창만 검었다 (9/4 감사).
    const dark = theme === "dark";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#f7f7f7");
  }, [theme]);

  useEffect(() => {
    if (!loginModalOpen) return;
    function closeOnEscape(event) {
      if (event.key === "Escape") setLoginModalOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [loginModalOpen]);

  async function fetchQuotaUsage() {
    try {
      const response = await fetch(`/api/quota-usage?t=${Date.now()}`);
      const data = await response.json();
      if (response.ok) setQuotaUsage(data);
    } catch {
    // 사용량 표시는 보조 정보라 실패해도 기본 흐름을 막지 않습니다.
    }
  }

  useEffect(() => {
    if (hasKey && (hasAccess || freeTier)) fetchTopVideos(topRegion, topFilter);
  }, [hasKey, hasAccess, freeTier, topRegion, topFilter]);

  const filteredTopVideos = useMemo(() => {
    const typeFiltered =
      topFilter === "shorts"
        ? topVideos.filter((video) => video.isShorts)
        : topFilter === "long"
          ? topVideos.filter((video) => !video.isShorts)
          : [...topVideos].sort((a, b) => Number(b.isShorts) - Number(a.isShorts));
    const tagFiltered = typeFiltered.filter((video) => matchesTopTag(video, topTag));
    // 시니어 탭을 직접 선택한 경우는 토글을 무시한다(빈 화면 방지)
    if (excludeSenior && topTag !== "senior") {
      return tagFiltered.filter((video) => !matchesTopTag(video, "senior"));
    }
    return tagFiltered;
  }, [topFilter, topTag, topVideos, excludeSenior]);

  const shortsTopVideos = useMemo(() => {
    const shorts = topVideos.filter((video) => video.isShorts);
    return shorts.length ? shorts : topVideos;
  }, [topVideos]);

  const favoriteChannels = useMemo(() => {
    const byId = new Map();
    // 1) 모든 즐겨찾기를 서버/로컬 메타(제목·썸네일)로 우선 카드화 — 분석 이력이 없는
    //    기기에서도 반드시 뜨게 한다. (예전엔 recent에 있는 채널만 떠서 다른 기기에서 안 보였음)
    favorites.forEach((channelId) => {
      const meta = favoriteMeta[channelId] || {};
      byId.set(channelId, { channelId, title: meta.title || "", thumbnail: meta.thumbnail || "" });
    });
    // 2) 이 기기에 분석 이력이 있으면 더 풍부한 정보(점수·날짜)로 덮어쓴다.
    recent.forEach((item) => {
      if (favorites.includes(item.channelId)) byId.set(item.channelId, item);
    });
    if (analysis?.channel && favorites.includes(analysis.channel.channelId)) {
      byId.set(analysis.channel.channelId, {
        channelId: analysis.channel.channelId,
        title: analysis.channel.title,
        thumbnail: analysis.channel.thumbnail,
        scores: analysis.scores,
        analyzedAt: analysis.analyzedAt,
      });
    }
    return [...byId.values()];
  }, [analysis, favorites, recent, favoriteMeta]);

  const dashboard = useMemo(() => {
    const ratios = recent.map((item) => item.scores?.viewSubRatio || 0).filter(Boolean);
    const avgRatio = ratios.length
      ? ratios.reduce((sum, value) => sum + value, 0) / ratios.length
      : 0;
    const topPick = [...recent].sort((a, b) => (b.scores?.gemScore || 0) - (a.scores?.gemScore || 0))[0];
    const topChannels = [...recent]
      .sort((a, b) => (b.scores?.gemScore || 0) - (a.scores?.gemScore || 0))
      .slice(0, 3);
    return {
      analyzed: new Set(recent.map((item) => item.channelId)).size,
      favorites: favorites.length,
      avgRatio,
      topPick,
      topChannels,
    };
  }, [favorites, recent]);

  async function saveApiKey() {
    const apiKey = apiKeyInput.trim();
    if (!apiKey) return;
    setSavingKey(true);
    setGlobalError("");
    try {
      const response = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "API 키 저장에 실패했습니다.");
      setHasKey(true);
      setApiKeyInput("");
      fetchQuotaUsage();
    } catch (error) {
      setGlobalError(error.message);
    } finally {
      setSavingKey(false);
    }
  }

  async function saveAccessCode() {
    const accessCode = accessCodeInput.trim();
    if (!accessCode) return;
    setSavingAccess(true);
    setGlobalError("");
    try {
      const response = await fetch("/api/access-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "액세스 코드 인증에 실패했습니다.");
      setHasAccess(true);
      setAccessPlan(data.accessPlan || "starter");
      setAccessInfo({
        kind: data.accessKind || null,
        expiresAt: data.accessExpiresAt || null,
        dailyLimit: data.accessDailyLimit ?? null,
        dailyUsed: 0,
      });
      setAccessCodeInput("");
      fetchQuotaUsage();
      fetchTopVideos(topRegion, topFilter);
    } catch (error) {
      setGlobalError(error.message);
    } finally {
      setSavingAccess(false);
    }
  }

  // 무료 체험 코드를 발급받아 곧바로 등록까지 처리한다 (소셜 계정당 1회).
  async function startFreeTrial() {
    if (!socialUser) {
      openLoginModal("trial");
      return;
    }
    setSavingAccess(true);
    setGlobalError("");
    try {
      const response = await fetch("/api/trial-code", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "체험 코드 발급에 실패했습니다.");
      if (data.alreadyIssued && !data.active) {
        throw new Error("무료 체험 기간이 이미 끝났습니다. 요금제를 구독하면 계속 사용할 수 있어요.");
      }
      const applyResponse = await fetch("/api/access-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: data.code }),
      });
      const applied = await applyResponse.json();
      if (!applyResponse.ok) throw new Error(applied.error || "체험 코드 등록에 실패했습니다.");
      setHasAccess(true);
      setAccessPlan(applied.accessPlan || "starter");
      setAccessInfo({
        kind: applied.accessKind || "trial",
        expiresAt: applied.accessExpiresAt || data.expiresAt || null,
        dailyLimit: applied.accessDailyLimit ?? null,
        dailyUsed: 0,
      });
      fetchQuotaUsage();
      fetchTopVideos(topRegion, topFilter);
      trackFunnel("trial_start");
    } catch (error) {
      setGlobalError(error.message);
    } finally {
      setSavingAccess(false);
    }
  }

  // OAuth 복귀 자동 체험 — 랜딩 CTA(3일 무료 체험 시작)의 약속을 클릭 1회로 이행한다.
  // configLoaded를 기다리는 이유: /api/config가 bound_user 라이선스를 자동 복원한 뒤의
  // hasAccess여야 기존 체험·유료 세션에 불필요한 발급을 하지 않는다.
  useEffect(() => {
    if (!autoTrialPending || !socialUser || !configLoaded) return;
    setAutoTrialPending(false);
    autoTrialTriedRef.current = true;
    enterApp("dashboard"); // 먼저 앱으로 — 발급 진행은 액세스 섹션 스피너로 보인다
    if (!hasAccess && !previewFree) startFreeTrial(); // 멱등: 기발급 계정은 같은 코드가 재등록된다
  }, [autoTrialPending, socialUser, configLoaded, hasAccess]);

  // 로그인은 됐는데 이용권이 없으면 체험 플래그가 없어도 발급을 시도한다.
  // 왜: 결제 페이지 경로로 로그인하면 viewpickPendingTrial이 안 찍혀서, 대시보드가 먼저 뜨고
  // 모든 API가 403인 빈 화면을 45초 봤다(9/18 실측). 랜딩의 약속("로그인만 하면 시작")과도 어긋난다.
  // 만료자(expiredAccess)는 제외 — 그쪽은 만료 안내 패널이 따로 있다. 페이지 로드당 1회만.
  useEffect(() => {
    // previewFree: 운영자 무료 보기 미리보기 중엔 체험을 발급하지 않는다
    if (!configLoaded || !socialUser || hasAccess || expiredAccess || autoTrialPending || previewFree) return;
    if (autoTrialTriedRef.current || savingAccess) return;
    autoTrialTriedRef.current = true;
    startFreeTrial();
  }, [configLoaded, socialUser, hasAccess, expiredAccess, autoTrialPending, savingAccess, previewFree]);

  function startSocialLogin(provider) {
    trackFunnel("provider_click", provider);
    // 체험 목적 로그인은 OAuth 복귀 후 자동으로 체험 시작까지 이어준다
    // (모달 약속: "로그인만 하면 바로 시작됩니다"). provider 클릭 시점에 기록해야
    // 모달만 열고 이탈한 경우 잔여 플래그가 남지 않는다.
    if (loginReason === "trial") writeStorage("viewpickPendingTrial", Date.now());
    const nextPath = loginNextRef.current;
    const start = `/api/auth/${provider}/start${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;
    if (isAndroidInApp()) {
      // 인앱 안에서 OAuth를 시작하지 않고, 같은 로그인을 크롬에서 이어가도록 ?login=<provider>로
      // 넘긴다(수신은 마운트 이펙트). 체험 의도는 localStorage가 브라우저 간에 안 넘어가므로
      // 쿼리로 같이 보낸다. 현재 URL을 그대로 쓰는 이유: ref=threads 유입 표식을 크롬까지 끌고 간다.
      const target = new URL(window.location.href);
      target.hash = "";
      target.searchParams.set("login", provider);
      if (loginReason === "trial") target.searchParams.set("trial", "1");
      if (nextPath) target.searchParams.set("next", nextPath);
      // 폴백 판정은 "지금 보이는가"가 아니라 "클릭 뒤에 화면을 떠났다는 증거가 있는가"로 한다.
      // 크롬이 뜨면 웹뷰는 visibilitychange(hidden)·pagehide를 받는다. 그 증거가 없으면 intent를
      // 아무도 안 받은 것이므로 예전처럼 인앱에서 진행한다 — 시점 상태(visibilityState)만 보면
      // 웹뷰가 처음부터 hidden을 보고하는 환경에서 사용자가 그 자리에 갇힌다(9/3 검증에서 재현).
      // 갇히는 쪽이 이중 실행보다 나쁘므로 폴백은 의심스러우면 돈다.
      let left = false;
      const mark = () => {
        if (document.visibilityState === "hidden") left = true;
      };
      const markLeft = () => {
        left = true;
      };
      document.addEventListener("visibilitychange", mark);
      window.addEventListener("pagehide", markLeft);
      const intentUrl = chromeIntentUrl(target.toString());
      handoffUrlRef.current = intentUrl;
      window.location.href = intentUrl;
      setTimeout(() => {
        document.removeEventListener("visibilitychange", mark);
        window.removeEventListener("pagehide", markLeft);
        if (!left) {
          window.location.href = start;
          return;
        }
        // 크롬이 받았다. 이 인앱 화면엔 로그인이 절대 안 붙으므로 버튼 대신 안내로 바꾼다.
        setHandoffProvider(provider);
      }, 2500);
      return;
    }
    window.location.href = start;
  }

  async function logoutSocial() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      // 접근 상태도 즉시 회수 (서버 세션의 access_code도 함께 제거됨).
      // 새로고침 없이도 화면이 잠긴 상태로 돌아가고, 랜딩으로 이동시킨다.
      setSocialUser(null);
      setIsAdminUser(false);
      setHasAccess(false);
      setAccessPlan("none");
      setAccessInfo({ kind: null, expiresAt: null, dailyLimit: null, dailyUsed: 0 });
      setViewMode("landing");
      window.scrollTo({ top: 0 });
    }
  }

  async function fetchTopVideos(region = topRegion, filter = topFilter, collect = false) {
    if (!hasKey || !(hasAccess || freeTier)) return;
    const selectedRegion = REGIONS.find((item) => item.code === region);
    if (selectedRegion?.plan === "pro" && accessPlan !== "pro") {
      setTopError("일본/미국 Shorts 보드는 Pro 플랜에서 사용할 수 있습니다.");
      return;
    }
    setTopLoading(true);
    setTopError("");
    setTopNotice("");
    topPollRef.current += 1;
    const videoType = filter === "shorts" ? "shorts" : "all";
    const loadBoard = async () => {
      const response = await fetch(`/api/top-videos?region=${region}&limit=300&videoType=${videoType}&t=${Date.now()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Top300을 불러오지 못했습니다.");
      return data;
    };
    try {
      // 재수집(수십 초)을 기다리는 동안 빈 화면을 보이지 않도록,
      // 캐시본을 먼저 그리고 수집이 끝나면 새 데이터로 바꿔치운다.
      const cached = await loadBoard();
      setTopVideos(cached.videos || []);
      setTopUpdatedAt(cached.updatedAt || "");
      setTopMeta(cached.tier === "free" ? { lockedAccelerating: cached.lockedAccelerating || 0, lockedNew: cached.lockedNew || 0, paidTotal: cached.paidTotal || 0 } : null);
      setTopLoading(false);
      if (collect && filter === "shorts") {
        setTopNotice("새 데이터 수집 중… 그동안 최근 수집분을 보여드리고 있어요.");
        const collectResponse = await fetch("/api/collect-shorts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ region, force: true }),
        });
        const collectData = await collectResponse.json();
        if (!collectResponse.ok) throw new Error(collectData.error || "Shorts 수집에 실패했습니다.");
        const fresh = await loadBoard();
        setTopVideos(fresh.videos || []);
        setTopUpdatedAt(fresh.updatedAt || "");
        setTopNotice(collectData.notice || fresh.notice || "");
      } else {
        setTopNotice(cached.notice || "");
        // 서버가 오래된 수집분을 즉시 내주고 재수집을 백그라운드로 돌리는 중이면 끝날 때까지 다시 받아온다.
        if (cached.collecting) pollFreshBoard(loadBoard);
      }
      if (hasAccess) fetchQuotaUsage();
    } catch (error) {
      setTopError(error.message);
      setTopNotice("");
    } finally {
      setTopLoading(false);
    }
  }

  // 백그라운드 재수집(지역당 45~70초)이 끝나면 새 데이터로 바꿔치운다. 요청 안에서 수집을 기다리던
  // 구조에서는 그날 첫 방문자가 73초를 통째로 기다렸다(2026-09-23). 15초 간격, 최대 10회.
  async function pollFreshBoard(loadBoard) {
    const token = topPollRef.current;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 15000));
      if (topPollRef.current !== token) return; // 지역/필터 변경 등으로 새 로드가 시작됨
      try {
        const fresh = await loadBoard();
        if (topPollRef.current !== token) return;
        if (fresh.collecting) continue;
        setTopVideos(fresh.videos || []);
        setTopUpdatedAt(fresh.updatedAt || "");
        setTopNotice(fresh.notice || "");
        fetchQuotaUsage();
        return;
      } catch {
        return;
      }
    }
  }

  async function analyzeChannel(nextQuery, options = {}) {
    const value = (nextQuery || query).trim();
    if (!value && !options.channelId) return;
    if (!hasKey || !hasAccess) {
      setGlobalError("액세스 코드를 먼저 입력해주세요.");
      return;
    }
    setAnalysisLoading(true);
    setAnalysisError("");
    setActiveTab("explore");
    try {
      const response = await fetch("/api/channel-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: value, channelId: options.channelId || "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "채널 분석에 실패했습니다.");
      setAnalysis(data);
      setQuery(data.channel.customUrl || data.channel.title || value);
      setRecent((current) => {
        const item = {
          channelId: data.channel.channelId,
          title: data.channel.title,
          thumbnail: data.channel.thumbnail,
          subscriberCount: data.channel.subscriberCount,
          scores: data.scores,
          analyzedAt: data.analyzedAt,
        };
        return [item, ...current.filter((entry) => entry.channelId !== item.channelId)].slice(0, 12);
      });
      if (accessInfo.dailyLimit && !data.cached) {
        setAccessInfo((current) => ({ ...current, dailyUsed: current.dailyUsed + 1 }));
      }
      fetchQuotaUsage();
    } catch (error) {
      setAnalysisError(error.message);
    } finally {
      setAnalysisLoading(false);
    }
  }

  function toggleFavorite(channel) {
    setFavorites((current) => {
      if (current.includes(channel.channelId)) {
        return current.filter((id) => id !== channel.channelId);
      }
      return [...current, channel.channelId];
    });
  }

  function updateNote(channelId, value) {
    setNotes((current) => ({ ...current, [channelId]: value }));
  }

  function toggleTrackVideo(video) {
    setTrackedVideos((current) => {
      if (current.some((item) => item.videoId === video.videoId)) {
        return current.filter((item) => item.videoId !== video.videoId);
      }
      if (current.length >= 30) {
        setGlobalError("영상 추적은 최대 30개까지 가능합니다. 대시보드에서 기존 추적을 해제해주세요.");
        return current;
      }
      return [{ videoId: video.videoId, title: video.title || "" }, ...current];
    });
  }

  function enterApp(nextTab = "dashboard") {
    trackFunnel("cta_click", nextTab);
    // 비로그인 상태에선 앱 대신 로그인 모달부터 — 로그인 없이는 앱 진입 불가.
    if (!socialUser) {
      openLoginModal("trial");
      return;
    }
    // 히스토리에 앱 진입을 기록해 브라우저 뒤로가기가 사이트 이탈이 아니라
    // 랜딩 복귀가 되게 한다. 연타로 중복 쌓이지 않게 현재 상태를 확인.
    if (window.history.state?.view !== "app") {
      window.history.pushState({ view: "app", tab: nextTab }, "");
    }
    setViewMode("app");
    setActiveTab(nextTab);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // 첫 진입 온보딩 — 체험 사용자가 어디부터 봐야 하는지 4단계로 안내한다.
    if (!readStorage("viewpickOnboardingDone", false)) setOnboardingOpen(true);
  }

  function finishOnboarding() {
    writeStorage("viewpickOnboardingDone", true);
    setOnboardingOpen(false);
  }

  function scrollLandingRef(ref) {
    setViewMode("landing");
    window.setTimeout(() => {
      // 섹션 이동을 URL 해시에도 남긴다 — clipscope.co/#pricing 처럼 공유·딥링크가 되게.
      // ?ref=threads 같은 유입 표식은 그대로 보존. 히어로는 해시 없이 루트로.
      const base = window.location.pathname + window.location.search;
      // 소개(히어로)는 섹션 시작점이 아니라 페이지 최상단으로 — scrollIntoView로 가면
      // 스티키 헤더 높이만큼 어긋나 "제일 위"가 아니게 된다 (2026-08-14 사용자 지적)
      if (ref === introRef) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        window.history.replaceState(window.history.state, "", base);
        return;
      }
      ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (ref.current?.id) window.history.replaceState(window.history.state, "", `${base}#${ref.current.id}`);
    }, 50);
  }

  // reason: 모달을 연 이유. 랜딩에서 "3일 무료 체험 시작"을 눌렀는데 모달이 그냥 "로그인"만
  // 요구하면 약속이 끊긴다 — 실제로 체험 CTA를 누르고 로그인 모달에서 이탈한 방문자를
  // 계측으로 확인했다(2026-08-01). 이유별로 문구를 바꿔 랜딩의 약속을 그대로 이어받는다.
  // onClick 핸들러로 직접 넘겨 쓰는 자리가 있어 이벤트 객체가 들어올 수 있으므로 문자열만 인정한다.
  function openLoginModal(reason) {
    const next = typeof reason === "string" && LOGIN_COPY[reason] ? reason : "login";
    trackFunnel("login_modal_open", next);
    setLoginReason(next);
    setViewMode("landing");
    setLoginModalOpen(true);
  }

  // 랜딩 헤더 — 스크롤하면 플로팅 알약형으로 축소(데스크톱), 모바일은 햄버거 메뉴
  const headerScrolled = useScroll(10);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    // 메뉴가 열려 있는 동안 뒤 배경 스크롤 잠금
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    if (viewMode !== "landing") setMobileNavOpen(false);
  }, [viewMode]);

  function mobileNavGo(action) {
    setMobileNavOpen(false);
    // 메뉴가 body 스크롤을 잠그고 있어, 닫힌 뒤에 실행해야 스크롤 이동이 된다
    window.setTimeout(action, 80);
  }

  const canUseService = hasKey && hasAccess;
  const freeView = hasKey && !hasAccess && freeTier;
  async function togglePreviewFree(next) {
    try {
      await fetch("/api/admin/preview-tier", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tier: next ? "free" : "" }) });
    } finally {
      window.location.reload();
    }
  }

  // 사용 계측: 앱 진입(페이지 로드당 1회) · 탭 전환 · 대시보드 섹션 노출(절반 이상 보일 때, 로드당 1회).
  // 섹션은 데이터가 온 뒤에 마운트되므로 MutationObserver로 새 [data-usage]를 계속 주워 관찰한다.
  const usageSeenRef = useRef(new Set());
  useEffect(() => {
    if (canUseService) trackUsage("dashboard_open");
  }, [canUseService]);
  useEffect(() => {
    if (canUseService) trackUsage("tab_view", activeTab);
  }, [canUseService, activeTab]);
  useEffect(() => {
    if (!canUseService || typeof IntersectionObserver === "undefined") return undefined;
    const seen = usageSeenRef.current;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const name = entry.target.dataset.usage;
        if (entry.isIntersecting && name && !seen.has(name)) {
          seen.add(name);
          trackUsage("section_view", name);
        }
      });
    }, { threshold: 0.5 });
    const observed = new WeakSet();
    const scan = () => {
      document.querySelectorAll("[data-usage]").forEach((el) => {
        if (!observed.has(el)) {
          observed.add(el);
          io.observe(el);
        }
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [canUseService]);
  const pageMeta = PAGE_META[activeTab] || PAGE_META.dashboard;

  return (
    <div className={`${theme === "dark" ? "theme-dark dark" : "theme-light"}${viewMode === "landing" ? " landing-brut" : viewMode === "app" ? " app-brut" : ""} min-h-screen bg-[var(--vp-bg)] text-[var(--vp-text)]`}>
      <header
        className={cn(
          "sticky top-0 z-30 w-full border-b border-[var(--vp-border)] bg-[var(--vp-header)]",
          viewMode === "landing" && "landing-header mx-auto",
          viewMode === "landing" && headerScrolled && !mobileNavOpen && "is-floating",
        )}
      >
        <div className="flex min-h-[58px] items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <BrandMark onClick={() => (viewMode === "landing" ? window.scrollTo({ top: 0, behavior: "smooth" }) : enterApp("dashboard"))} />
            {/* 랜딩 태그라인 삭제(2026-08-14) — 히어로가 설명하는 걸 로고 옆에서 반복할 이유 없음.
                앱 모드의 이 자리는 태그라인이 아니라 상태 표시라 유지 */}
            {/* 수집 데이트라인 — 랜딩 스트립 캡션과 같은 문법. 셸 전체가 한 신문처럼 읽히고, 데이터 신선도도 알려준다 (2026-10-10 독창성 3번) */}
            {viewMode !== "landing" && topUpdatedAt && (
              <span className="brut-num hidden text-[15px] text-[#FF3D00] sm:inline">{fmtKstDateline(topUpdatedAt)} 수집분</span>
            )}
            {viewMode !== "landing" && (
              <span className="hidden text-sm text-[var(--vp-muted-text)] sm:inline">
                {isAdminUser
                  ? `${canUseService ? "인증 완료" : "인증 필요"} · 오늘 ${quotaUsage?.searchCalls || 0}회 검색 호출`
                  : `${canUseService ? "인증 완료" : "인증 필요"}${accessInfo.dailyLimit ? ` · 오늘 분석 ${accessInfo.dailyUsed}/${accessInfo.dailyLimit}회` : ""}`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {viewMode === "landing" && (
              <div className="hidden items-center gap-4 text-sm font-semibold text-[var(--vp-muted-text)] md:flex">
                <button className="hover:text-[var(--vp-text)]" onClick={() => scrollLandingRef(introRef)}>소개</button>
                <button className="hover:text-[var(--vp-text)]" onClick={() => scrollLandingRef(featuresRef)}>기능</button>
                <button className="hover:text-[var(--vp-text)]" onClick={() => scrollLandingRef(pricingRef)}>요금제</button>
                {!socialUser && (
                  <button className="hover:text-[var(--vp-text)]" onClick={openLoginModal}>로그인</button>
                )}
                <button className="hover:text-[var(--vp-text)]" onClick={() => scrollLandingRef(faqRef)}>FAQ</button>
              </div>
            )}
            {viewMode === "app" && <span className="hidden text-xs text-[var(--vp-muted-text)] md:inline">진행 중 0</span>}
            {isAdminUser && socialUser && (
              <a
                href="/admin"
                className="hidden rounded-md border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--vp-accent)] hover:brightness-110 md:inline-block"
                title="운영자 대시보드 — 라이선스 발급/연장"
              >
                운영자
              </a>
            )}
            {socialUser && (
              <div className={cn("items-center gap-2", viewMode === "landing" ? "hidden md:flex" : "flex")}>
                {socialUser.avatar && <img className="size-7 rounded-md border border-[var(--vp-border)] object-cover" src={socialUser.avatar} alt="" />}
                <span className="hidden max-w-28 truncate text-xs font-semibold text-[var(--vp-text)] md:inline">{socialUser.name}</span>
                <button className="rounded-md border border-[var(--vp-border)] px-2 py-1 text-xs text-[var(--vp-muted-text)] hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]" onClick={logoutSocial}>
                  로그아웃
                </button>
              </div>
            )}
            {/* 다크 토글 삭제 — 앱도 흰 바탕 고정(2026-10-10) */}
            {viewMode === "landing" ? (
              <>
                <button
                  className="hidden rounded-md bg-[var(--vp-accent)] px-3 py-2 text-xs font-bold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)] md:inline-block"
                  onClick={() => enterApp("dashboard")}
                >
                  시작하기
                </button>
                <button
                  type="button"
                  aria-label={mobileNavOpen ? "메뉴 닫기" : "메뉴 열기"}
                  aria-expanded={mobileNavOpen}
                  className="grid size-9 place-items-center rounded-sm border border-[var(--vp-border)] bg-[var(--vp-soft)] text-[var(--vp-text)] transition-colors hover:bg-[var(--vp-hover)] md:hidden"
                  onClick={() => setMobileNavOpen((current) => !current)}
                >
                  <MenuToggleIcon open={mobileNavOpen} className="size-5" duration={300} />
                </button>
              </>
            ) : (
              <button
                className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs font-bold text-[var(--vp-text)] hover:bg-[var(--vp-hover)]"
                onClick={() => scrollLandingRef(introRef)}
              >
                소개
              </button>
            )}
          </div>
        </div>
      </header>

      {viewMode === "landing" && mobileNavOpen && (
        <div className="fixed inset-x-0 bottom-0 top-[58px] z-40 flex flex-col justify-between overflow-y-auto bg-[var(--vp-bg)] p-4 animate-in fade-in slide-in-from-top-2 duration-200 md:hidden">
          <nav className="grid gap-1">
            {[
              ["소개", introRef],
              ["기능", featuresRef],
              ["요금제", pricingRef],
              ["FAQ", faqRef],
            ].map(([label, targetRef]) => (
              <button
                key={label}
                className="rounded-md px-3 py-3 text-left text-base font-semibold text-[var(--vp-text)] hover:bg-[var(--vp-hover)]"
                onClick={() => mobileNavGo(() => scrollLandingRef(targetRef))}
              >
                {label}
              </button>
            ))}
            {isAdminUser && socialUser && (
              <a
                href="/admin"
                className="rounded-md px-3 py-3 text-left text-base font-semibold text-[var(--vp-accent)] hover:bg-[var(--vp-hover)]"
              >
                운영자 대시보드 →
              </a>
            )}
          </nav>
          <div className="grid gap-2 pb-2">
            {socialUser ? (
              <div className="flex items-center justify-between rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  {socialUser.avatar && (
                    <img className="size-7 rounded-md border border-[var(--vp-border)] object-cover" src={socialUser.avatar} alt="" />
                  )}
                  <span className="truncate text-sm font-semibold text-[var(--vp-text)]">{socialUser.name}</span>
                </div>
                <button
                  className="shrink-0 rounded-md border border-[var(--vp-border)] px-2.5 py-1.5 text-xs text-[var(--vp-muted-text)] hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]"
                  onClick={() => mobileNavGo(logoutSocial)}
                >
                  로그아웃
                </button>
              </div>
            ) : (
              <button
                className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-3 text-sm font-semibold text-[var(--vp-text)] hover:bg-[var(--vp-hover)]"
                onClick={() => mobileNavGo(() => openLoginModal())}
              >
                이미 회원이세요? 로그인
              </button>
            )}
            <button
              className="rounded-md bg-[var(--vp-accent)] px-4 py-3 text-sm font-bold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
              onClick={() => mobileNavGo(() => enterApp("dashboard"))}
            >
              3일 무료 체험 시작
            </button>
          </div>
        </div>
      )}

      {viewMode === "landing" ? (
        <LandingPage
          introRef={introRef}
          featuresRef={featuresRef}
          pricingRef={pricingRef}
          loginRef={loginRef}
          faqRef={faqRef}
          socialUser={socialUser}
          onSocialLogin={startSocialLogin}
          onSocialLogout={logoutSocial}
          onLoginOpen={openLoginModal}
          onEnterApp={enterApp}
          onLegal={setLegalView}
        />
      ) : (
      <main className="grid min-h-[calc(100vh-59px)] lg:grid-cols-[auto_minmax(0,1fr)]">
        <WorkspaceSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          regions={REGIONS}
          region={topRegion}
          onRegionSelect={(code) => {
            const target = REGIONS.find((item) => item.code === code);
            if (target?.plan === "pro" && accessPlan !== "pro") {
              setGlobalError("일본/미국 Shorts 보드는 Pro 플랜에서 사용할 수 있습니다.");
              scrollLandingRef(pricingRef);
              return;
            }
            setTopRegion(code);
          }}
          accessPlan={accessPlan}
          canUseService={canUseService}
          freeView={freeView}
          quotaUsage={quotaUsage}
          onIntro={() => scrollLandingRef(introRef)}
          onPricing={() => scrollLandingRef(pricingRef)}
        />

        <section className="min-w-0 space-y-5 px-4 py-5 lg:px-6">
          <div className="border-b-[3px] border-black pb-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-[2rem] leading-none text-[var(--vp-text)] md:text-[2.5rem]">{pageMeta.title}</h1>
                <p className="mt-2 text-[15px] text-[var(--vp-muted-text)]">{pageMeta.description}</p>
              </div>
              {/* 바로가기 2개는 내비와 중복이라 대시보드에서만(삭제 테스트, 2026-10-10 화면별 채점) */}
              {activeTab === "dashboard" && !freeView && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="h-10 gap-2 rounded-md bg-[var(--vp-accent)] px-4 text-sm font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
                    onClick={() => setActiveTab("top")}
                  >
                    Shorts 300 열기
                  </Button>
                  <Button
                    className="h-10 gap-2 rounded-md border-2 border-black bg-transparent px-4 text-sm font-semibold text-[var(--vp-text)] hover:bg-[var(--vp-hover)]"
                    onClick={() => setActiveTab("explore")}
                  >
                    <Search className="size-4" />
                    채널 분석
                  </Button>
                </div>
              )}
            </div>
          </div>

          {!hasKey && (
            <section className="rounded-lg border border-[var(--vp-warning-border)] bg-[var(--vp-warning-soft)] p-5">
              <div className="mb-4 flex items-center gap-2 font-bold text-[var(--vp-warning)]">
                <KeyRound className="size-5" />
                운영용 YouTube API 키가 필요합니다
              </div>
              <p className="mb-4 text-sm leading-6 text-[var(--vp-warning)] opacity-80">
                실제 구매자는 API 키를 입력하지 않습니다. 운영자는 서버 제공 API 키를 한 번만 등록하거나 .env의 YOUTUBE_API_KEY로 설정하세요.
              </p>
              <div className="flex flex-col gap-3 md:flex-row">
                <Input
                  className="h-11 border-[var(--vp-border)] bg-[var(--vp-panel)] text-[var(--vp-text)] placeholder:text-[var(--vp-muted-text)]"
                  value={apiKeyInput}
                  placeholder="AIza..."
                  onChange={(event) => setApiKeyInput(event.target.value)}
                />
                <Button
                  className="h-11 rounded-md bg-[var(--vp-warning)] px-6 font-bold text-black hover:opacity-90"
                  onClick={saveApiKey}
                  disabled={savingKey}
                >
                  {savingKey ? <Loader2 className="size-4 animate-spin" /> : "저장"}
                </Button>
              </div>
            </section>
          )}

          {/* 체험 만료 1문항 설문 — 후기가 아니라 "왜 안 샀는지" 진단. 운영자는 ?survey=preview 로 미리보기(저장 안 됨) (2026-10-10) */}
          {socialUser && (expiredAccess?.kind === "trial" || (isAdminUser && surveyPreview)) && trialSurvey && !trialSurvey.answered && (
            <TrialExitSurvey
              onSubmit={submitTrialSurvey}
              onSeePricing={() => {
                trackFunnel("pricing_view", "expired_panel");
                scrollLandingRef(pricingRef);
              }}
            />
          )}
          {freeView && !FREE_LOCKED_TABS[activeTab] && (
            <FreeTierBanner
              previewFree={previewFree}
              expiredAccess={expiredAccess}
              onSeePricing={() => {
                trackFunnel("pricing_view", "free_banner");
                scrollLandingRef(pricingRef);
              }}
              onExitPreview={() => togglePreviewFree(false)}
              accessCodeInput={accessCodeInput}
              setAccessCodeInput={setAccessCodeInput}
              onSaveCode={saveAccessCode}
              savingAccess={savingAccess}
            />
          )}
          {hasKey && !hasAccess && !freeTier && (
            <section className="rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] p-5">
              <div className="mb-4 flex items-center gap-2 font-bold text-[var(--vp-accent)]">
                <KeyRound className="size-5" />
                {expiredAccess
                  ? expiredAccess.kind === "trial"
                    ? "무료 체험이 끝났어요"
                    : "이용권이 만료됐어요"
                  : "구매 후 받은 액세스 코드를 입력하세요"}
              </div>
              {expiredAccess ? (
                <>
                  <p className="mb-4 text-sm leading-6 text-[var(--vp-text)]">
                    {new Date(expiredAccess.expiredAt).toLocaleDateString("ko-KR", { month: "long", day: "numeric" })}에
                    만료됐어요. 즐겨찾기와 추적 목록은 계정에 그대로 남아 있고,
                    이용권을 등록하면 바로 이어서 볼 수 있습니다.
                  </p>
                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <Button
                      className="h-11 rounded-md bg-[var(--vp-accent)] px-6 font-bold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
                      onClick={() => {
                        trackFunnel("pricing_view", "expired_panel");
                        scrollLandingRef(pricingRef);
                      }}
                    >
                      이용권 보기 — 월 9,900원부터
                    </Button>
                    <span className="text-xs text-[var(--vp-muted-text)]">
                      결제하면 코드가 자동 등록돼 바로 열립니다 · <b className="text-[var(--vp-text)]">7일 이내 미사용 시 전액 환불</b>
                    </span>
                  </div>
                  <p className="mb-4 border-t border-[var(--vp-border)] pt-4 text-xs text-[var(--vp-muted-text)]">
                    이미 결제하고 받은 코드가 있다면 아래에 입력하세요.
                  </p>
                </>
              ) : (
                <p className="mb-4 text-sm leading-6 text-[var(--vp-text)]">
                  결제 또는 운영자 발급 코드만 입력하면 CLIPSCOPE 서버 API로 바로 사용할 수 있습니다. 사용자는 별도 YouTube API 키를 만들 필요가 없습니다.
                </p>
              )}
              {!hasAccessCodesConfigured && (
                <div className="mb-4 rounded-lg border border-[var(--vp-warning-border)] bg-[var(--vp-warning-soft)] px-3 py-2 text-sm text-[var(--vp-warning)]">
                  운영 코드가 아직 설정되지 않았습니다. 서버 환경변수에 운영 코드를 추가하세요.
                </div>
              )}
              <div className="flex flex-col gap-3 md:flex-row">
                <Input
                  className="h-11 border-[var(--vp-border)] bg-[var(--vp-panel)] text-[var(--vp-text)] placeholder:text-[var(--vp-muted-text)]"
                  value={accessCodeInput}
                  placeholder="CS-XXXX-XXXX-XXXX"
                  onChange={(event) => setAccessCodeInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") saveAccessCode();
                  }}
                />
                <Button
                  className="h-11 rounded-md bg-[var(--vp-accent)] px-6 font-bold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
                  onClick={saveAccessCode}
                  disabled={savingAccess}
                >
                  {savingAccess ? <Loader2 className="size-4 animate-spin" /> : "코드 인증"}
                </Button>
              </div>
              {/* 만료 사용자에게 체험 버튼은 함정이다 — 계정당 1회라 눌러도 에러만 난다 */}
              <div className={`mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--vp-border)] pt-4 ${expiredAccess ? "hidden" : ""}`}>
                <span className="text-sm text-[var(--vp-muted-text)]">아직 코드가 없으신가요?</span>
                <Button
                  className="h-9 rounded-md border border-[color:var(--vp-accent)] bg-transparent px-4 text-sm font-bold text-[var(--vp-accent)] hover:bg-[var(--vp-accent-soft)]"
                  onClick={startFreeTrial}
                  disabled={savingAccess}
                >
                  {savingAccess ? <Loader2 className="size-4 animate-spin" /> : `${socialUser ? "" : "로그인하고 "}3일 무료 체험 시작`}
                </Button>
                <span className="text-xs text-[var(--vp-muted-text)]">카드 등록 없음 · 하루 채널 분석 {TRIAL_DAILY_ANALYSES}회 · 계정당 1회</span>
              </div>
            </section>
          )}

          {(globalError || topError || analysisError) && (
            <div role="alert" className="rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-4 py-3 text-sm font-semibold text-[var(--vp-accent)]">
              {globalError || topError || analysisError}
            </div>
          )}

          <TrialExpiryBanner accessInfo={accessInfo} onSeePricing={() => scrollLandingRef(pricingRef)} />

          {/* 이메일 동의항목을 켜기 전에 가입한 카카오 세션은 재로그인 전까지 이메일이 비어 있다(세션 90일).
              만료·결제 안내가 닿지 않는 계정이므로 한 번의 재동의를 유도한다. */}
          {socialUser?.provider === "kakao" && !socialUser?.email && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-3 text-sm">
              <span className="text-[var(--vp-muted-text)]">
                <b className="text-[var(--vp-text)]">이메일 제공 동의가 필요해요</b> — 체험 만료·결제 안내를 받으려면 카카오 동의를 한 번만 갱신해주세요.
              </span>
              <a
                className="rounded-md border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--vp-accent)] transition hover:brightness-110"
                href="/api/auth/kakao/start"
              >
                동의 갱신하기
              </a>
            </div>
          )}

          {/* 서버 전체 API 쿼터 게이지는 운영자에게만 — 일반 사용자는 공용 수치를 보고
              "내가 쓴 건가?" 오해하기 쉬워서, 본인과 관련된 사용량만 보여준다.
              다른 탭에서는 화면만 차지해서 대시보드에서만 노출한다. */}
          {canUseService && isAdminUser && activeTab === "dashboard" && <QuotaUsagePanel usage={quotaUsage} onRefresh={fetchQuotaUsage} accessPlan={accessPlan} accessInfo={accessInfo} />}
          {canUseService && !isAdminUser && <MyUsagePanel accessPlan={accessPlan} accessInfo={accessInfo} />}

          {freeView && (activeTab === "dashboard" || activeTab === "top") && (
            <FreeBoard
              videos={topVideos}
              meta={topMeta}
              updatedAt={topUpdatedAt}
              loading={topLoading}
              onSeePricing={() => {
                trackFunnel("pricing_view", "free_board");
                scrollLandingRef(pricingRef);
              }}
            />
          )}
          {freeView && FREE_LOCKED_TABS[activeTab] && (
            <LockedTab
              tab={activeTab}
              onOpenBoard={() => setActiveTab("top")}
              onSeePricing={() => {
                trackFunnel("pricing_view", `locked_${activeTab}`);
                scrollLandingRef(pricingRef);
              }}
            />
          )}

          {!freeView && activeTab === "dashboard" && (
            <Dashboard
              data={dashboard}
              topVideos={shortsTopVideos}
              collectedAt={topUpdatedAt}
              niche={niche}
              onChangeNiche={() => setNichePickerOpen(true)}
              onAnalyze={analyzeChannel}
              onOpenTop={() => setActiveTab("top")}
              trackedVideos={trackedVideos}
              trackedSyncTick={trackedSyncTick}
              onTrackVideo={toggleTrackVideo}
              accessPlan={accessPlan}
            />
          )}

          {!freeView && activeTab === "explore" && (
            <Explore
              query={query}
              setQuery={setQuery}
              analysis={analysis}
              loading={analysisLoading}
              favorites={favorites}
              note={analysis?.channel ? notes[analysis.channel.channelId] || "" : ""}
              onAnalyze={() => analyzeChannel(query)}
              onAnalyzeChannel={analyzeChannel}
              recent={recent}
              onFavorite={toggleFavorite}
              onNote={updateNote}
              trackedVideos={trackedVideos}
              onTrackVideo={toggleTrackVideo}
              accessPlan={accessPlan}
              onRequirePro={() => {
                setGlobalError("CSV 내보내기는 Pro 플랜에서 사용할 수 있습니다.");
                scrollLandingRef(pricingRef);
              }}
            />
          )}

          {!freeView && activeTab === "discover" && (
            <DiscoverChannels
              accessPlan={accessPlan}
              favorites={favorites}
              onFavorite={toggleFavorite}
              onRequirePro={() => {
                setGlobalError("일본/미국 채널 발견은 Pro 플랜에서 사용할 수 있습니다.");
                scrollLandingRef(pricingRef);
              }}
              onAnalyze={analyzeChannel}
            />
          )}

          {!freeView && activeTab === "top" && (
            <Top300
              region={topRegion}
              setRegion={setTopRegion}
              filter={topFilter}
              setFilter={setTopFilter}
              tag={topTag}
              setTag={setTopTag}
              excludeSenior={excludeSenior}
              onToggleExcludeSenior={() => {
                setExcludeSenior((current) => {
                  const next = !current;
                  writeStorage("viewpickExcludeSenior", next);
                  return next;
                });
              }}
              videos={filteredTopVideos}
              rawCount={topVideos.length}
              loading={topLoading}
              updatedAt={topUpdatedAt}
              notice={topNotice}
              accessPlan={accessPlan}
              onRequirePro={() => {
                setGlobalError("일본/미국 Shorts 보드는 Pro 플랜에서 사용할 수 있습니다.");
                scrollLandingRef(pricingRef);
              }}
              onRefresh={() => fetchTopVideos(topRegion, topFilter, true)}
              onAnalyze={analyzeChannel}
              trackedVideos={trackedVideos}
              onTrackVideo={toggleTrackVideo}
            />
          )}

          {!freeView && activeTab === "tags" && (
            <TagBoard
              videos={shortsTopVideos}
              region={topRegion}
              setRegion={setTopRegion}
              accessPlan={accessPlan}
              onRequirePro={() => {
                setGlobalError("일본/미국 보드는 Pro 플랜에서 사용할 수 있습니다.");
                scrollLandingRef(pricingRef);
              }}
              onOpenTag={(tagKey) => {
                setTopTag(tagKey);
                setTopFilter("shorts");
                setActiveTab("top");
              }}
              onAnalyze={analyzeChannel}
              trackedVideos={trackedVideos}
              onTrackVideo={toggleTrackVideo}
            />
          )}

          {!freeView && activeTab === "activity" && (
            <ActivityTab
              favorites={favoriteChannels}
              recent={recent}
              notes={notes}
              onAnalyze={analyzeChannel}
              onOpenExplore={() => setActiveTab("explore")}
            />
          )}

          {activeTab === "mypage" && (
            <MyPageTab
              socialUser={socialUser}
              isAdminUser={isAdminUser}
              accessPlan={accessPlan}
              accessInfo={accessInfo}
              paid={canUseService}
              previewFree={previewFree}
              onTogglePreview={togglePreviewFree}
              onLogout={logoutSocial}
              onLegal={setLegalView}
            />
          )}

          {/* 니치 선택은 투어보다 먼저 — 첫 3분을 "내 니치 기준"으로 시작시킨다 (2026-10-10 개인화) */}
          {viewMode === "app" && canUseService && (nichePickerOpen || (userStateLoaded && !niche)) && (
            <NichePicker
              current={niche}
              onPick={(key) => {
                setNiche(key);
                setNichePickerOpen(false);
              }}
              onClose={niche ? () => setNichePickerOpen(false) : undefined}
            />
          )}
          {onboardingOpen && canUseService && !(nichePickerOpen || (userStateLoaded && !niche)) && (
            <OnboardingTour onFinish={finishOnboarding} onGoTab={setActiveTab} />
          )}

          <SiteFooter
            onIntro={() => {
              scrollLandingRef(introRef);
            }}
            onLegal={setLegalView}
          />
        </section>
      </main>
      )}
      <LoginModal
        open={loginModalOpen}
        user={socialUser}
        lastProvider={lastProvider}
        providers={authProviders}
        reason={loginReason}
        onClose={() => setLoginModalOpen(false)}
        onLogin={startSocialLogin}
        onLogout={logoutSocial}
        handoff={handoffProvider}
        onReopenHandoff={() => {
          if (handoffUrlRef.current) window.location.href = handoffUrlRef.current;
        }}
        onCancelHandoff={() => setHandoffProvider("")}
      />
      {handoffNotice && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-[520px] rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-panel)] px-4 py-3 text-sm text-[var(--vp-text)] shadow-lg"
        >
          <div className="font-semibold">로그인이 이 브라우저(Chrome)에 저장됐어요.</div>
          <div className="mt-1 text-[var(--vp-muted-text)]">
            스레드 앱으로 돌아가면 로그인 전 화면으로 보입니다. 여기서 계속 이용해주세요.
          </div>
          <button
            type="button"
            className="mt-2 h-8 rounded-md border border-[var(--vp-border)] px-3 text-xs font-semibold hover:bg-[var(--vp-hover)]"
            onClick={() => setHandoffNotice(false)}
          >
            알겠어요
          </button>
        </div>
      )}
      {legalView && (
        <LegalModal
          type={legalView}
          onClose={() => {
            setLegalView("");
            if (["/terms", "/privacy", "/refund"].includes(window.location.pathname)) window.history.replaceState(window.history.state, "", "/");
          }}
        />
      )}
    </div>
  );
}

const HERO_SLIDES = ["대시보드", "채널 분석", "즐겨찾기", "메모"];
const HERO_SLIDE_COUNT = 3;

// 체험 일일 채널 분석 한도 — app.py DEFAULT_TRIAL_DAILY_ANALYSIS_LIMIT와 같은 값이어야 한다.
// 8/12에 서버는 3→10으로 올렸는데 랜딩 문구 세 곳이 "3회"로 남아 가입 순간에 스스로 깎아 말하고 있었다 (9/4).
const TRIAL_DAILY_ANALYSES = 10;

// 히어로 아래에 흐르는 "지금 가속 중인 Shorts" 실데이터 스트립.
// 수집기가 실측한 데이터를 그대로 보여주는 게 어떤 목업보다 강한 증거라서,
// 데이터가 4개 미만이면(수집 초기 등) 통째로 숨긴다.
const ONBOARDING_STEPS = [
  {
    tab: "dashboard",
    target: "tour-briefing",
    icon: Zap,
    title: "오늘 뭐 올리지 — 여기부터 보세요",
    text: "이 카드가 '지금 올라탈 영상 · 진입할 니치 · 먹히는 소재'를 매일 3줄로 요약합니다. 즐겨찾기를 해두면 급성장 신호도 이 화면에 쌓입니다.",
  },
  {
    tab: "dashboard",
    target: "tour-rising",
    icon: TrendingUp,
    title: "급상승 레이더 — 지금 뜨는 채널",
    text: "최근 3일간 조회수가 가장 많이 늘어난 중소 채널을 매일 자동으로 찾아냅니다. 한국·일본·미국 탭을 바꿔가며 벤치마킹할 채널을 고르세요.",
  },
  {
    tab: "dashboard",
    target: "tour-tracked",
    icon: Bookmark,
    title: "영상 추적 — 성장 곡선을 기록",
    text: "궁금한 영상을 추적해두면 12시간마다 조회수를 기록해, 반짝 바이럴인지 꾸준한 성장인지 곡선으로 보여줍니다. 차트에서 사라져도 기록은 계속됩니다.",
  },
  {
    tab: "top",
    target: "tour-board",
    icon: Flame,
    title: "Shorts 300 — 실측 상승 속도 보드",
    text: "카드의 '시간당 +N' 배지를 클릭하면 실측 성장 곡선이 열립니다. 궁금한 영상은 '영상 추적'을 눌러두세요 — 순위에서 사라져도 기록이 계속 쌓입니다.",
  },
  {
    tab: "tags",
    target: "tour-topic-search",
    icon: Search,
    title: "소재 검색 — 아무거나 쳐보세요",
    text: "이 검색창에 소재를 입력하면 평균 조회수·경쟁 채널 수·이번 주 추세까지 실측 성적표가 나옵니다. 아래에는 태그별 지금 인기 영상이 정리됩니다.",
  },
  {
    tab: "explore",
    target: "tour-explore-input",
    icon: TrendingUp,
    title: "채널 분석 — 따라하기 레시피까지",
    text: "여기에 채널 URL이나 이름을 넣으면 히트 공식, 업로드 타이밍, 제목 공식까지 나옵니다. 내 채널을 등록하면 진단 모드로 바뀝니다.",
  },
];

// 니치 선택 — 첫 진입(또는 1면 "바꾸기")에서 뜬다. 고르면 1면·브리핑·리캡이 그 니치 기준으로 재배열된다 (2026-10-10 개인화)
const TRIAL_SURVEY_OPTIONS = [
  { key: "same_as_youtube", label: "유튜브 인기탭이랑 뭐가 다른지 모르겠다" },
  { key: "price", label: "쓸 만한데 월 9,900원은 아니다" },
  { key: "no_channel", label: "아직 채널을 시작 안 해서 쓸 데가 없었다" },
  { key: "no_time", label: "바빠서 거의 못 들어왔다" },
  { key: "missing_feature", label: "원하는 기능이 없었다", withNote: true },
];

// 체험 만료 1문항 설문. 글 쓰게 하지 않는다 — 버튼 하나. "기능" 항목만 한 줄 메모(선택). 답은 운영자만 본다 (2026-10-10)
function TrialExitSurvey({ onSubmit, onSeePricing }) {
  const [picked, setPicked] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  async function send(key, text) {
    setSending(true);
    const ok = await onSubmit(key, text || "");
    setSending(false);
    if (ok) setDone(true);
  }
  if (done) {
    return (
      <section className="border-[3px] border-black bg-white p-5">
        <div className="brut-num text-[14px] tracking-[0.08em] text-[#FF3D00]">고마워요</div>
        <h2 className="mt-2 text-xl">이 답이 다음 버전을 정해요.</h2>
        <p className="mt-2 text-[15px] leading-6 text-[var(--vp-muted-text)]">즐겨찾기와 추적 목록은 계정에 그대로 있어요.</p>
        <button type="button" className="mt-4 border-2 border-black bg-black px-5 py-3 text-sm font-semibold text-white hover:bg-[#FF3D00] hover:border-[#FF3D00]" onClick={onSeePricing}>
          이용권 보기 — 월 9,900원부터
        </button>
      </section>
    );
  }
  return (
    <section className="border-[3px] border-black bg-white p-5" aria-label="체험 만료 설문">
      <div className="brut-num text-[14px] tracking-[0.08em] text-[#FF3D00]">체험 종료 · 한 문항</div>
      <h2 className="mt-2 text-xl">3일 써 보니 어땠어요?</h2>
      <p className="mt-2 text-[15px] leading-6 text-[var(--vp-muted-text)]">하나만 눌러 주세요. 답은 저희만 보고, 다음에 뭘 고칠지 정하는 데 써요.</p>
      <div className="mt-4 grid gap-2">
        {TRIAL_SURVEY_OPTIONS.map((option) => {
          const active = picked === option.key;
          return (
            <div key={option.key}>
              <button
                type="button"
                disabled={sending}
                className={`w-full border px-4 py-3 text-left text-sm font-semibold transition ${active ? "border-black bg-black text-white" : "border-black bg-white text-black hover:bg-black hover:text-white"}`}
                onClick={() => {
                  if (option.withNote) {
                    setPicked(option.key);
                    return;
                  }
                  send(option.key, "");
                }}
              >
                {option.label}
              </button>
              {option.withNote && active && (
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    className="h-11 flex-1 border border-black bg-white px-3 text-sm outline-none placeholder:text-[var(--vp-muted-text)]"
                    value={note}
                    maxLength={300}
                    placeholder="어떤 기능이었는지 한 줄 (선택)"
                    onChange={(event) => setNote(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") send(option.key, note);
                    }}
                  />
                  <button type="button" disabled={sending} className="h-11 border-2 border-black bg-black px-5 text-sm font-semibold text-white hover:bg-[#FF3D00] hover:border-[#FF3D00]" onClick={() => send(option.key, note)}>
                    {sending ? "보내는 중" : "보내기"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function NichePicker({ current, onPick, onClose }) {
  const options = TOP_TAG_FILTERS.filter((item) => item.key !== "all");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="니치 선택">
      <div className="w-full max-w-lg border-[3px] border-black bg-white p-6">
        <div className="brut-num text-[14px] tracking-[0.08em] text-[#FF3D00]">첫 설정</div>
        <h2 className="mt-2 text-[1.75rem] leading-none">어떤 니치를 하세요?</h2>
        <p className="mt-3 text-[15px] leading-6 text-[var(--vp-muted-text)]">
          1면 헤드라인과 오늘의 브리핑을 그 니치 기준으로 먼저 보여드려요. 언제든 1면에서 바꿀 수 있어요.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {options.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`border px-3 py-2 text-sm font-semibold transition ${current === item.key ? "border-black bg-black text-white" : "border-black bg-white text-black hover:bg-black hover:text-white"}`}
              onClick={() => onPick(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black pt-4">
          <button type="button" className="text-sm font-semibold underline underline-offset-4 hover:text-[#FF3D00]" onClick={() => onPick("none")}>
            아직 정하지 않았어요
          </button>
          {onClose && (
            <button type="button" className="border-2 border-black bg-white px-4 py-2 text-sm font-semibold hover:bg-black hover:text-white" onClick={onClose}>
              닫기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function OnboardingTour({ onFinish, onGoTab }) {
  // 말풍선(코치마크) 투어: 실제 화면 요소를 스포트라이트로 비추고 옆에 설명을 붙인다.
  // 대상 요소가 아직 없으면(데이터 미축적 등) 중앙 카드로 폴백.
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  // 대상 요소를 끝내 못 찾았을 때만 중앙 카드로 폴백. 탐색 중에는 말풍선을 그리지 않아
  // '중앙에서 목표 위치로 날아가는' 이동 애니메이션이 생기지 않는다.
  const [fallback, setFallback] = useState(false);
  const current = ONBOARDING_STEPS[step];
  const Icon = current.icon;

  useEffect(() => {
    onGoTab(current.tab);
    let cancelled = false;
    let tries = 0;
    setRect(null);
    setFallback(false);

    function measure() {
      const element = document.querySelector(`[data-tour="${current.target}"]`);
      if (!element) return false;
      element.scrollIntoView({ block: "center" });
      requestAnimationFrame(() => {
        if (!cancelled) setRect(element.getBoundingClientRect());
      });
      return true;
    }
    function locate() {
      if (cancelled) return;
      if (measure()) return;
      if (tries++ < 12) setTimeout(locate, 100);
      else setFallback(true);
    }
    setTimeout(locate, 150);

    const update = () => {
      const element = document.querySelector(`[data-tour="${current.target}"]`);
      if (element) setRect(element.getBoundingClientRect());
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const BUBBLE_WIDTH = 336;
  const BUBBLE_HEIGHT = 210;
  const placeBelow = rect ? rect.bottom + BUBBLE_HEIGHT + 16 < window.innerHeight : true;
  const bubbleStyle = rect
    ? {
        top: placeBelow ? rect.bottom + 14 : Math.max(rect.top - BUBBLE_HEIGHT - 14, 12),
        left: Math.min(Math.max(rect.left, 12), Math.max(window.innerWidth - BUBBLE_WIDTH - 12, 12)),
      }
    : { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };

  return (
    <div className="fixed inset-0 z-50">
      {/* 투어 중 화면 조작 차단 */}
      <div className="absolute inset-0" />
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-xl border-2 border-[color:var(--vp-accent)] transition-all duration-300"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-black/55" />
      )}
      {(rect || fallback) && (
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="fixed w-[336px] max-w-[calc(100vw-24px)] rounded-xl border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5 shadow-2xl"
        style={bubbleStyle}
      >
        {rect && (
          <div
            className={`absolute left-8 size-3 rotate-45 border-[var(--vp-border)] bg-[var(--vp-panel)] ${
              placeBelow ? "-top-1.5 border-l border-t" : "-bottom-1.5 border-b border-r"
            }`}
          />
        )}
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--vp-accent-soft)]">
            <Icon className="size-5 text-[var(--vp-accent)]" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[var(--vp-muted-text)]">{step + 1} / {ONBOARDING_STEPS.length}</div>
            <h3 className="text-sm font-bold text-[var(--vp-text)]">{current.title}</h3>
          </div>
        </div>
        <p className="mt-2.5 text-[13px] leading-6 text-[var(--vp-muted-text)]">{current.text}</p>
        <div className="mt-4 flex items-center justify-between">
          <button className="text-xs font-semibold text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]" onClick={onFinish}>
            건너뛰기
          </button>
          <div className="flex items-center gap-1.5">
            {ONBOARDING_STEPS.map((_, index) => (
              <span key={index} className={`size-1.5 rounded-full ${index === step ? "bg-[var(--vp-accent)]" : "bg-[var(--vp-border)]"}`} />
            ))}
            {step > 0 && (
              <button className="ml-2 h-8 rounded-md border border-[var(--vp-border)] px-3 text-xs font-semibold text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]" onClick={() => setStep(step - 1)}>
                이전
              </button>
            )}
            <Button
              className="ml-1 h-8 rounded-md bg-[var(--vp-accent)] px-3.5 text-xs font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
              onClick={() => (step < ONBOARDING_STEPS.length - 1 ? setStep(step + 1) : onFinish())}
            >
              {step < ONBOARDING_STEPS.length - 1 ? "다음" : "시작하기"}
            </Button>
          </div>
        </div>
      </motion.div>
      )}
    </div>
  );
}

// 랜딩의 히어로/미리보기/라이브 스트립이 같은 공개 데이터를 쓰므로 요청은 한 번만 보낸다.
let _landingHighlightsPromise = null;
function fetchLandingHighlights() {
  if (!_landingHighlightsPromise) {
    _landingHighlightsPromise = fetch("/api/landing-highlights")
      .then((response) => (response.ok ? response.json() : { videos: [] }))
      .catch(() => ({ videos: [] }));
  }
  return _landingHighlightsPromise;
}

function HitArchiveSection() {
  // 적중 아카이브: "감지 시점 → 현재 M배" 실측 실적. 판매 페이지의 증거 자료.
  const [hits, setHits] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/hit-archive?region=KR")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data) setHits(data.hits || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (hits.length < 3) return null;

  return (
    <section className="landing-fade border-t border-[var(--vp-border)] py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">Track Record</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)] [text-wrap:balance]">먼저 감지하고, 실제로 터졌습니다</h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-[1.6]">
        CLIPSCOPE 수집기가 상승 신호를 처음 기록한 시점과 현재 조회수를 그대로 보여드립니다.
        보정도 선별도 없는 실측 스냅샷 기록입니다.
      </p>
      {/* 숫자가 사진보다 크다: 배수를 Anton으로 세우고 썸네일은 옆에 작게 잘라 붙인다 */}
      <div className="mt-10 grid gap-x-10 md:grid-cols-2">
        {dedupeHitsByChannel(hits).slice(0, 6).map((hit) => (
          <a
            key={hit.url}
            href={hit.url}
            target="_blank"
            rel="noreferrer"
            className="group grid grid-cols-[1fr_auto] items-start gap-4 border-t-[3px] border-black py-5 hover:text-[#FF3D00]"
          >
            <div className="min-w-0">
              <div className="brut-num text-[clamp(3rem,7vw,5.5rem)] leading-none text-[#FF3D00]"><CountUp value={hit.multiplier} suffix="배" /></div>
              <div className="mt-2 line-clamp-2 text-[15px] font-bold leading-snug">{hit.title}</div>
              <div className="mt-1 text-[13px]">
                감지 시점 {fmtCompact(hit.detectedViews)}회 → 현재 {fmtCompact(hit.currentViews)}회 · {Math.max(Math.round(hit.days), 1)}일
              </div>
            </div>
            <img className="aspect-[3/4] w-20 border-2 border-black object-cover md:w-24" src={hit.thumbnail} alt="" loading="lazy" />
          </a>
        ))}
      </div>
      <p className="mt-6 text-[13px]">* 최근 14일 수집 스냅샷 기준, 감지 시점 = 상승 속도를 처음 계산할 수 있었던 두 번째 스냅샷.</p>
    </section>
  );
}

// 랜딩 공개 티저는 요청 1회만 (fetchLandingHighlights와 같은 패턴).
let _landingDiscoverPromise = null;
function fetchLandingDiscover() {
  if (!_landingDiscoverPromise) {
    _landingDiscoverPromise = fetch("/api/landing-discover")
      .then((response) => (response.ok ? response.json() : { channels: [] }))
      .catch(() => ({ channels: [] }));
  }
  return _landingDiscoverPromise;
}

// 스크럽 리빌 — 애니메이션 진행도를 시간이 아니라 스크롤 위치에 직접 묶는다(애플 제품 페이지 방식).
// 내리면 정재생, 올리는 순간 그 지점부터 역재생. 트리거식(whileInView)은 "다시 처음부터"라
// 사용자가 원한 되감기 느낌이 아니었다(8/29). 진행도에 스프링을 얹어 급스크롤에도 관성이 남는다.
const SCRUB_STEP = 0.07; // 항목 간 시차 (진행도 기준)
const SCRUB_SPAN = 0.42; // 항목 하나가 나타나는 데 쓰는 진행 구간

function scrubRange(index, offset = 0) {
  const start = Math.min(index * SCRUB_STEP + offset, 1 - SCRUB_SPAN);
  return [start, start + SCRUB_SPAN];
}

function ScrubReveal({ progress, index, className, ariaHidden, children }) {
  const range = scrubRange(index);
  const opacity = useTransform(progress, range, [0, 1]);
  const y = useTransform(progress, range, [28, 0]);
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return (
      <div aria-hidden={ariaHidden} className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div aria-hidden={ariaHidden} style={{ opacity, y }} className={className}>
      {children}
    </motion.div>
  );
}

function LandingDiscoverTeaser({ onEnterApp }) {
  // 히든 채널 티저: "구독자 대비 조회가 비정상적으로 높은 채널"을 랜딩에서 실데이터로 증명.
  // 상위 3개는 공개, 나머지는 블러 + CTA — 잠긴 카드에 실제 썸네일이 비쳐야 설득력이 있다.
  const [channels, setChannels] = useState([]);
  // 실측 채널 수는 매일 늘어난다 — 하드코딩하면 곧 우리를 과소 표기하게 된다(2,000 → 실제 3,000+).
  // 100 단위로 내림해 "3,062개" 같은 과한 정밀도 대신 안정적인 하한을 보여준다.
  const [dailyChannels, setDailyChannels] = useState(0);
  const [discoverTotal, setDiscoverTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchLandingDiscover().then((data) => {
      if (cancelled) return;
      if (Array.isArray(data?.channels)) setChannels(data.channels);
      setDiscoverTotal(Number(data?.total) || 0);
    });
    fetchLandingHighlights().then((data) => {
      if (!cancelled) setDailyChannels(Number(data?.dailySnapshotChannels) || 0);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (channels.length < 4) return null;

  const dailyChannelLabel = dailyChannels >= 100 ? (Math.floor(dailyChannels / 100) * 100).toLocaleString("ko-KR") : "";
  // useScroll(target)은 훅이 붙는 시점에 ref가 이미 DOM에 있어야 측정한다. 이 컴포넌트에서
  // 훅을 부르면 데이터 로드 전 return null 동안 ref가 비어 progress가 0에 굳는다(8/29 실측)
  // — 그래서 섹션이 실제로 렌더될 때만 마운트되는 Inner에 훅을 둔다.
  return <LandingDiscoverTeaserInner channels={channels} dailyChannelLabel={dailyChannelLabel} discoverTotal={discoverTotal} onEnterApp={onEnterApp} />;
}

function LandingDiscoverTeaserInner({ channels, dailyChannelLabel, discoverTotal, onEnterApp }) {
  // 스크럽 진행도: 섹션 상단이 뷰포트 88% 지점에 오면 0, 38% 지점까지 올라오면 1 (되돌리면 역재생).
  const revealRef = useRef(null);
  const { scrollYProgress: revealRaw } = useScrollProgress({ target: revealRef, offset: ["start 0.88", "start 0.38"] });
  const revealProgress = useSpring(revealRaw, { stiffness: 140, damping: 26, mass: 0.4 });

  // 리더보드 리스트 → 좌 텍스트 / 우 채널 메뉴 2단 쇼케이스 (2026-08-29 사용자 결정).
  // 호버한 채널의 아바타가 왼쪽에서 GSAP 클립 리빌로 갈아 끼워진다. 상위 3개만 공개는 유지.
  const showcaseItems = channels
    .filter((channel) => channel.thumbnail)
    .slice(0, 5)
    .map((channel, index) => ({
      num: String(index + 1).padStart(2, "0"),
      name: channel.title,
      image: upscaleAvatar(channel.thumbnail),
      meta: `구독 ${fmtCompact(channel.subscriberCount)}명 · 영상당 평균 ${fmtCompact(channel.avgViews)}회`,
      multiple: Number(channel.multiple) || 0,
    }));
  if (showcaseItems.length < 3) return null;

  return (
    <section ref={revealRef} className="landing-fade border-t border-[var(--vp-border)] py-16">
      <ScrubReveal progress={revealProgress} index={0}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">Live Data</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)] [text-wrap:balance]">
          지금 레이더에 잡혀 있는 히든 채널
        </h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-[1.6]">
          {dailyChannelLabel ? `매일 채널 ${dailyChannelLabel}개 실측에서 ` : "매일 쌓는 채널 실측에서 "}
          구독자 대비 조회수가 비정상적으로 높은 채널을 찾아냅니다.
          아래는 지금 이 순간의 실제 발굴 결과입니다. 가입하면 3일간 무료로 전체를 볼 수 있습니다.
        </p>
      </ScrubReveal>
      {/* 타블로이드 편집: 회색 라운드 SVG 카드 덱(옛 시스템)은 정보가 없어 삭제. 전체 폭 리더보드 —
          번호·배수는 Anton, 채널명은 제목 서체, 3px 괘선. 전 행 검정(회색 비활성 처리는 잠긴 것처럼 읽혔다) (2026-10-10 재채점) */}
      <ol className="mt-10 border-t-[3px] border-black">
        {showcaseItems.map((item) => (
          <li
            key={item.num}
            className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-black py-4 md:grid-cols-[72px_64px_minmax(0,1fr)_auto] md:gap-6 md:py-5"
          >
            <span className="brut-num text-[clamp(1.75rem,3vw,2.5rem)] leading-none">{item.num}</span>
            <img src={item.image} alt="" loading="lazy" className="hidden size-16 border-2 border-black object-cover md:block" />
            <div className="min-w-0">
              <h3 className="truncate text-[clamp(1.5rem,3.2vw,2.75rem)] leading-none group-hover:text-[#FF3D00]">{item.name}</h3>
              <div className="mt-2 text-[13px]">{item.meta}</div>
            </div>
            <div className="text-right">
              <div className="brut-num text-[clamp(2.5rem,6vw,5rem)] leading-none text-[#FF3D00]">
                <CountUp value={item.multiple} decimals={0} suffix="배" />
              </div>
              <div className="text-[13px] font-semibold">구독자 대비 조회</div>
            </div>
          </li>
        ))}
      </ol>
      <ScrubReveal progress={revealProgress} index={4} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="text-[15px]">
          {discoverTotal > showcaseItems.length ? `외 ${fmtNumber(discoverTotal - showcaseItems.length)}개 채널은 잠겨 있습니다.` : ""}
        </p>
        <button
          className="flex items-center gap-2 border-2 border-black bg-black px-6 py-4 text-base text-white hover:border-[#FF3D00] hover:bg-[#FF3D00]"
          onClick={() => {
            trackFunnel("cta_click", "discover_teaser");
            onEnterApp("discover");
          }}
        >
          <Lock className="size-4" />
          {discoverTotal > 0 ? `3일 무료로 ${fmtNumber(discoverTotal)}개 전체 보기` : "3일 무료로 전체 보기"}
        </button>
      </ScrubReveal>
    </section>
  );
}

function LandingLiveStrip() {
  const [items, setItems] = useState([]);
  const [collectedAt, setCollectedAt] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchLandingHighlights().then((data) => {
      if (cancelled) return;
      setItems(Array.isArray(data.videos) ? data.videos : []);
      setCollectedAt(typeof data.collectedAt === "string" ? data.collectedAt : "");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length < 4) return null;
  const loop = [...items, ...items];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="mt-10 w-full"
    >
      {/* 데이트라인: 신문 1면처럼 "언제 수집한 수치인지"를 캡션에 박는다 — 실측 주장을 시각으로 증명 */}
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold">
        <span>지금 가속 중인 Shorts — 수집기가 실측한 시간당 조회수 증가율</span>
        {collectedAt && <span className="brut-num text-[15px] text-[#FF3D00]">{fmtKstDateline(collectedAt)} 수집</span>}
      </div>
      <div className="vp-marquee-mask overflow-hidden">
        <div className="vp-marquee flex w-max gap-3">
          {loop.map((video, index) => (
            <a
              key={`${video.videoId}-${index}`}
              href={video.url}
              target="_blank"
              rel="noreferrer"
              className="group relative w-32 shrink-0 overflow-hidden rounded-lg border-2 border-black bg-black"
              aria-label={`${video.title} — 시간당 +${fmtCompact(video.viewsPerHour)}회`}
            >
              <div className="aspect-[9/16] w-full overflow-hidden">
                {/* 스트립은 히어로 안이라 첫 화면에 걸리는 앞쪽 8장은 eager — 나머지(마퀴 뒷부분·복제분)만 lazy (9/4 감사) */}
                <img
                  src={video.thumbnail}
                  alt=""
                  loading={index < 8 ? "eager" : "lazy"}
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-black p-2">
                <div
                  className="text-[11px] leading-tight text-white"
                  style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
                >
                  {video.title}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[var(--vp-accent-strong)]">+{fmtCompact(video.viewsPerHour)}/시간</div>
              </div>
              {video.accelerating && (
                <div className="absolute left-0 top-0 bg-[#FF3D00] px-1.5 py-0.5 text-[11px] font-bold text-white">
                  가속 중
                </div>
              )}
            </a>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// 체험 만료 넛지 — trial 코드가 48시간 내 만료될 때만 뜬다. 만료 후엔 서버가
// hasAccess를 끊으므로 여기서는 "만료 임박" 구간만 책임진다.
// ── 무료 보기 · 유료 혜택 (2026-10-14) ──────────────────────────────────────────
// 무료 = 조회수 총량 순위(직전 회차). 무엇이 지금 늘고 있는지는 서버가 보내지 않는다 — 개수만 잠금으로 보여준다.
const FREE_VS_PAID = [
  ["쇼츠 순위", "상위 100개 · 직전 수집 회차", "300개 · 최신 수집분"],
  ["조회수 증가 속도 · 가속 배지", "—", "영상마다 표시"],
  ["오늘의 1면 · 내 니치 · 숨은 채널", "—", "열림"],
  ["채널 분석", "—", "하루 한도 안에서"],
  ["아침 니치 메일 · 날짜별 증가 순위", "—", "열림"],
];

const FREE_LOCKED_TABS = {
  explore: { title: "채널 분석은", desc: "채널 주소 하나로 평균 조회수, 구독자 대비 조회수, 업로드 시간대, 조회수가 많이 나온 영상의 공통점을 분석합니다." },
  discover: { title: "채널 발견은", desc: "구독자는 적은데 조회수가 많이 나오는 채널을 모아서 보여줍니다." },
  tags: { title: "태그별 인기는", desc: "드라마·영화·게임 같은 주제별로 이번 주 조회수 흐름과 영상 수를 비교합니다." },
  activity: { title: "내 활동은", desc: "즐겨찾기한 채널과 추적 중인 영상의 조회수 변화를 12시간마다 기록합니다." },
};

function FreeVsPaidTable() {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b-[3px] border-black">
          <th className="py-2 pr-3 font-semibold"> </th>
          <th className="py-2 pr-3 font-semibold">무료 보기</th>
          <th className="py-2 font-semibold text-[#FF3D00]">이용권</th>
        </tr>
      </thead>
      <tbody>
        {FREE_VS_PAID.map(([label, free, paid]) => (
          <tr key={label} className="border-b border-black/20 last:border-b-0">
            <td className="py-2 pr-3 font-medium">{label}</td>
            <td className="py-2 pr-3 text-[var(--vp-muted-text)]">{free}</td>
            <td className="py-2 font-semibold">{paid}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function FreeTierBanner({ previewFree, expiredAccess, onSeePricing, onExitPreview, accessCodeInput, setAccessCodeInput, onSaveCode, savingAccess }) {
  const [codeOpen, setCodeOpen] = useState(false);
  return (
    <section data-usage="free-locked" className="border-b-[3px] border-black pb-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="brut-num text-[14px] tracking-[0.08em] text-[#FF3D00]">무료 보기</span>
        {previewFree && (
          <>
            <span className="text-xs font-semibold">운영자 미리보기 중</span>
            <button type="button" className="text-xs font-semibold underline underline-offset-4" onClick={onExitPreview}>
              미리보기 끄기
            </button>
          </>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-[15px] leading-6 text-[var(--vp-text)]">
        {expiredAccess?.kind === "trial" ? "무료 체험이 끝나서 지금은 무료 보기로 이용 중이에요. " : expiredAccess ? "이용권이 만료돼서 지금은 무료 보기로 이용 중이에요. " : ""}
        조회수 총량 순위를 직전 수집 회차 기준으로 보여드려요. 지금 조회수가 늘고 있는 영상, 가속 배지, 숨은 채널, 채널 분석은 이용권에서 열립니다.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className="h-11 bg-[#FF3D00] px-5 text-sm font-bold text-white hover:bg-black" onClick={onSeePricing}>
          이용권 보기 — 월 9,900원부터
        </button>
        <button type="button" className="text-sm font-semibold underline underline-offset-4" onClick={() => setCodeOpen((v) => !v)}>
          받은 코드가 있어요
        </button>
      </div>
      {codeOpen && (
        <div className="mt-3 flex max-w-xl flex-col gap-2 md:flex-row">
          <Input
            className="h-11 border-black bg-white"
            value={accessCodeInput}
            placeholder="CS-XXXX-XXXX-XXXX"
            onChange={(event) => setAccessCodeInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSaveCode();
            }}
          />
          <Button className="h-11 bg-black px-6 font-bold text-white hover:bg-[#FF3D00]" onClick={onSaveCode} disabled={savingAccess}>
            {savingAccess ? <Loader2 className="size-4 animate-spin" /> : "코드 인증"}
          </Button>
        </div>
      )}
    </section>
  );
}

function FreeBoard({ videos, meta, updatedAt, loading, onSeePricing }) {
  const locked = meta && (meta.lockedAccelerating > 0 || meta.lockedNew > 0);
  return (
    <section data-usage="free-board" className="border border-black bg-white">
      <div className="flex flex-wrap items-end justify-between gap-2 px-4 py-4">
        <div>
          <h2 className="text-xl">Shorts 조회수 순위</h2>
          <p className="mt-1 text-sm text-[var(--vp-muted-text)]">
            {updatedAt ? `${fmtKstDateline(updatedAt)} 수집분 · ` : ""}조회수 총량 순 · 상위 {fmtNumber(videos.length)}개
          </p>
        </div>
      </div>
      {locked && (
        <button
          type="button"
          className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 border-y-[3px] border-black bg-black px-4 py-3 text-left text-white"
          onClick={onSeePricing}
        >
          <Lock className="size-4 shrink-0" />
          {meta.lockedAccelerating > 0 && (
            <span className="flex items-baseline gap-1.5">
              <span className="brut-num text-[1.75rem] leading-none text-[#FF3D00]">{fmtNumber(meta.lockedAccelerating)}</span>
              <span className="text-sm">개 지금 가속 중</span>
            </span>
          )}
          {meta.lockedNew > 0 && (
            <span className="flex items-baseline gap-1.5">
              <span className="brut-num text-[1.75rem] leading-none text-[#FF3D00]">{fmtNumber(meta.lockedNew)}</span>
              <span className="text-sm">개 최신 수집분에 새로 들어옴</span>
            </span>
          )}
          <span className="ml-auto flex items-center gap-1 text-sm font-semibold">
            어떤 영상인지는 이용권에서 보여요 <ChevronRight className="size-4" />
          </span>
        </button>
      )}
      {loading && <EmptyState icon={Loader2} title="순위를 불러오는 중입니다" description="최근 수집분을 읽고 있어요." spin />}
      {!loading && videos.length === 0 && <EmptyState icon={Flame} title="표시할 영상이 없습니다" description="다음 수집 회차 뒤에 다시 확인해 주세요." />}
      {!loading &&
        videos.map((video, index) => (
          <div key={video.videoId} className="vp-row-lazy border-t border-black/20">
            <div className="grid grid-cols-[28px_96px_minmax(0,1fr)] items-start gap-x-3 p-3 md:grid-cols-[48px_150px_1fr] md:items-center md:gap-4">
              <div className="brut-num pt-0.5 text-center text-xl leading-none md:pt-0 md:text-2xl">{index + 1}</div>
              <a href={video.url} target="_blank" rel="noreferrer" className="relative block overflow-hidden border border-black bg-white">
                <img className="aspect-video w-full object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
                <span className="absolute bottom-1 right-1 bg-black/80 px-1.5 py-0.5 text-xs text-white">{video.durationStr}</span>
              </a>
              <div className="min-w-0">
                <a href={video.url} target="_blank" rel="noreferrer" className="line-clamp-2 font-semibold hover:text-[#FF3D00]">
                  {video.title}
                </a>
                <div className="mt-1 text-sm text-[var(--vp-muted-text)]">
                  {video.channelTitle} · 조회 <b className="text-[var(--vp-text)]">{fmtCompact(video.viewCount)}</b> · 좋아요 {fmtCompact(video.likeCount)}
                </div>
              </div>
            </div>
            {index === 9 && (
              <div className="border-y-[3px] border-black bg-white px-4 py-4">
                <div className="mb-2 text-sm font-semibold">무료 보기와 이용권은 여기까지 달라요</div>
                <FreeVsPaidTable />
                <button type="button" className="mt-3 h-10 bg-[#FF3D00] px-4 text-sm font-bold text-white hover:bg-black" onClick={onSeePricing}>
                  이용권 보기
                </button>
              </div>
            )}
          </div>
        ))}
    </section>
  );
}

function LockedTab({ tab, onOpenBoard, onSeePricing }) {
  const info = FREE_LOCKED_TABS[tab];
  if (!info) return null;
  return (
    <section data-usage="free-locked" className="border border-black bg-white p-5">
      <div className="flex items-center gap-2">
        <Lock className="size-5" />
        <h2 className="text-xl">{info.title} 이용권에서 열려요</h2>
      </div>
      <p className="mt-2 max-w-2xl text-[15px] leading-6">{info.desc}</p>
      <div className="mt-5 max-w-2xl">
        <FreeVsPaidTable />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className="h-11 bg-[#FF3D00] px-5 text-sm font-bold text-white hover:bg-black" onClick={onSeePricing}>
          이용권 보기 — 월 9,900원부터
        </button>
        <button type="button" className="h-11 border-2 border-black px-5 text-sm font-bold hover:bg-black hover:text-white" onClick={onOpenBoard}>
          무료 조회수 순위 보기
        </button>
      </div>
    </section>
  );
}

// 유료 혜택 ① 아침 니치 브리핑 메일 — 켠 사람에게만 매일 09시 수집 직후 1통
function MorningBriefToggle({ variant = "card", className = "" }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [dismissed, setDismissed] = useState(() => readStorage("viewpickBriefHintDismissed", false));
  useEffect(() => {
    let cancelled = false;
    fetch("/api/morning-brief")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data) setState(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  async function toggle(next) {
    setBusy(true);
    setMsg("");
    try {
      const response = await fetch("/api/morning-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "설정을 바꾸지 못했어요.");
      setState(data);
      setMsg(next ? `내일 아침 9시부터 ${data.email}로 보내드려요.` : "아침 메일을 껐어요.");
    } catch (error) {
      setMsg(error.message);
    } finally {
      setBusy(false);
    }
  }
  if (!state) return null;
  if (variant === "inline") {
    if (state.enabled || dismissed) {
      return msg ? <div className={`border border-black bg-white px-4 py-3 text-sm ${className}`}>{msg}</div> : null;
    }
    return (
      <section data-usage="morning-brief" className={`flex flex-wrap items-center gap-3 border border-black bg-white px-4 py-3 ${className}`}>
        <Mail className="size-4 shrink-0" />
        <p className="min-w-0 flex-1 text-sm">
          <b>매일 아침 9시</b>, 내 니치에서 조회수가 가장 빠르게 늘고 있는 쇼츠 5개를 메일로 받아보세요.
        </p>
        <button type="button" className="h-9 bg-black px-4 text-sm font-bold text-white hover:bg-[#FF3D00]" onClick={() => toggle(true)} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : "메일로 받기"}
        </button>
        <button
          type="button"
          aria-label="안내 닫기"
          className="text-sm font-bold text-[var(--vp-muted-text)] hover:text-black"
          onClick={() => {
            setDismissed(true);
            writeStorage("viewpickBriefHintDismissed", true);
          }}
        >
          ✕
        </button>
        {msg && <div className="w-full text-sm text-[#FF3D00]">{msg}</div>}
      </section>
    );
  }
  return (
    <section data-usage="morning-brief" className={`rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Mail className="size-4" /> 아침 니치 브리핑 메일
          </h2>
          <p className="mt-1 text-sm text-[var(--vp-muted-text)]">
            매일 아침 9시 수집이 끝나면 내 니치에서 조회수가 가장 빠르게 늘고 있는 쇼츠 5개를 보내드려요.
            {state.email ? ` 받는 주소 ${state.email}` : " 메일 주소가 없는 계정이에요."}
          </p>
        </div>
        <button
          type="button"
          className={`h-9 shrink-0 px-4 text-sm font-bold ${state.enabled ? "bg-black text-white" : "border-2 border-black"}`}
          onClick={() => toggle(!state.enabled)}
          disabled={busy || (!state.enabled && !state.email)}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : state.enabled ? "켜짐 · 끄기" : "켜기"}
        </button>
      </div>
      {msg && <div className="mt-2 text-sm text-[#FF3D00]">{msg}</div>}
    </section>
  );
}

// 유료 혜택 ② 날짜별 조회수 증가 순위 — 예전 공개 /trends의 '그날 가장 많이 늘어난 순'을 앱 안으로 옮겼다
function GrowthArchive() {
  const [open, setOpen] = useState(() => readStorage("viewpickGrowthOpen", false));
  const [date, setDate] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/growth-archive${date ? `?date=${date}` : ""}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, date]);
  const dates = data?.dates || [];
  const current = data?.date || date;
  return (
    <section data-usage="growth-archive" className="overflow-hidden border border-black bg-white">
      <button
        type="button"
        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--vp-hover)] ${open ? "border-b border-black" : ""}`}
        onClick={() => {
          const next = !open;
          setOpen(next);
          writeStorage("viewpickGrowthOpen", next);
        }}
        aria-expanded={open}
      >
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <TrendingUp className="size-4 text-[#FF3D00]" />
          날짜별 조회수 증가 순위
          <span className="text-xs font-normal text-[var(--vp-muted-text)]">지난 14일 · 그날 가장 많이 늘어난 쇼츠 20개</span>
        </h3>
        <ChevronRight className={`size-4 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <div className="p-4">
          {dates.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {dates.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  className={`border px-2.5 py-1 text-xs font-semibold ${current === d ? "border-black bg-black text-white" : "border-black/30 hover:border-black"}`}
                  onClick={() => setDate(d)}
                >
                  {i === 0 ? "오늘(집계 중)" : `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`}
                </button>
              ))}
            </div>
          )}
          {loading && <div className="py-6 text-center text-sm text-[var(--vp-muted-text)]">불러오는 중…</div>}
          {!loading && data && data.items?.length === 0 && <div className="py-6 text-center text-sm text-[var(--vp-muted-text)]">이 날짜엔 비교할 기록이 없어요.</div>}
          {!loading &&
            (data?.items || []).map((item, index) => (
              <a
                key={item.videoId}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="grid grid-cols-[28px_72px_minmax(0,1fr)] items-center gap-3 border-t border-black/15 py-2 first:border-t-0 hover:bg-[var(--vp-hover)]"
              >
                <span className="brut-num text-center text-lg leading-none">{index + 1}</span>
                <img className="aspect-video w-full border border-black object-cover" src={item.thumbnail} alt="" loading="lazy" decoding="async" />
                <span className="min-w-0">
                  <span className="line-clamp-1 text-sm font-semibold">{item.title}</span>
                  <span className="text-xs text-[var(--vp-muted-text)]">
                    {item.channelTitle} · <b className="text-[#FF3D00]">그날 +{fmtCompact(item.dayGain)}</b> · 조회 {fmtCompact(item.viewCount)}
                  </span>
                </span>
              </a>
            ))}
        </div>
      )}
    </section>
  );
}

function TrialExpiryBanner({ accessInfo, onSeePricing }) {
  // 체험은 D-2부터, 유료 구독은 D-7부터 만료 안내 — 비자동갱신이라 리마인드가 없으면 이탈이 그대로 이탈로 끝난다.
  if (!accessInfo.expiresAt || !["trial", "subscription"].includes(accessInfo.kind)) return null;
  const remainMs = new Date(accessInfo.expiresAt).getTime() - Date.now();
  const windowMs = (accessInfo.kind === "trial" ? 48 : 24 * 7) * 3600 * 1000;
  if (Number.isNaN(remainMs) || remainMs <= 0 || remainMs > windowMs) return null;
  const remainHours = Math.max(Math.ceil(remainMs / 3600000), 1);
  const remainLabel = remainHours >= 48 ? `${Math.ceil(remainHours / 24)}일 뒤` : remainHours >= 24 ? "내일" : `${remainHours}시간 뒤`;
  const isTrial = accessInfo.kind === "trial";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-4 py-3">
      <div className="text-sm text-[var(--vp-text)]">
        <span className="font-semibold">{isTrial ? "무료 체험이" : "이용권이"} {remainLabel} 종료됩니다.</span>{" "}
        <span className="text-[var(--vp-muted-text)]">
          {isTrial
            ? "지금 결제하면 즐겨찾기와 추적 목록 그대로 이어서 쓸 수 있어요. 월 9,900원부터."
            : "지금 재결제하면 남은 기간 뒤에 그대로 이어붙습니다 — 하루도 손해 보지 않아요."}
        </span>
      </div>
      <button
        className="shrink-0 rounded-md bg-[var(--vp-accent)] px-4 py-2 text-sm font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
        onClick={onSeePricing}
      >
        {isTrial ? "요금제 보기" : "지금 갱신하기"}
      </button>
    </div>
  );
}

// 해시 딥링크는 세션당 1회만 소비 — 앱↔랜딩을 오가며 LandingPage가 재마운트될 때 묵은 해시로 튀지 않게
let landingHashConsumed = false;

function LandingPage({ introRef, featuresRef, pricingRef, loginRef, faqRef, socialUser, onSocialLogin, onSocialLogout, onLoginOpen, onEnterApp, onLegal }) {
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroBoardPage, setHeroBoardPage] = useState(0);
  const [showAllCompare, setShowAllCompare] = useState(false);

  // 요금제 섹션까지 스크롤했는지 기록한다. 랜딩만 훑고 나간 이탈과 가격을 보고 나간 이탈은
  // 원인이 전혀 다르다. threshold를 0.01로 두는 이유: 섹션이 뷰포트보다 커지면
  // 교차 비율이 큰 값에 절대 도달하지 못해 이벤트가 영영 안 찍힌다.
  useEffect(() => {
    const target = pricingRef?.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        trackFunnel("pricing_view");
        observer.disconnect(); // 세션당 1회
      },
      { threshold: 0.01 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [pricingRef]);
  // /#pricing 같은 해시 딥링크 — 첫 마운트 때 한 번만 해당 섹션으로. 스레드 답글에
  // "요금제 바로 보기" 링크를 붙일 수 있게 한다 (9/4). 섹션에 scroll-mt가 있어 헤더 밑으로 안 숨는다.
  useEffect(() => {
    if (landingHashConsumed) return;
    landingHashConsumed = true;
    const id = window.location.hash.slice(1);
    if (!/^(features|pricing|faq)$/.test(id)) return;
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 150);
    return () => window.clearTimeout(timer);
  }, []);
  // 히어로 보드 목업을 지금 실제 신호로 채운다 — 신뢰의 근거는 목업이 아니라 실물.
  const [heroData, setHeroData] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetchLandingHighlights().then((data) => {
      if (!cancelled && data) setHeroData(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  // 기능 미리보기 섹션이 갖고 있던 로테이션을 히어로 보드로 통합 — 3개씩 5초마다 교체.
  const heroPool = Array.isArray(heroData?.videos) && heroData.videos.length >= 3 ? heroData.videos : [];
  const heroBoardStart = (heroBoardPage % Math.max(1, Math.floor(heroPool.length / 3))) * 3;
  const heroVideos = heroPool.slice(heroBoardStart, heroBoardStart + 3);
  useEffect(() => {
    if (heroPool.length < 6 || heroSlide !== 0) return;
    const timer = setInterval(() => setHeroBoardPage((current) => current + 1), 5000);
    return () => clearInterval(timer);
  }, [heroPool.length, heroSlide]);
  const heroChannel = heroData?.sampleChannel || null;
  const heroRising = Array.isArray(heroData?.risingChannels) && heroData.risingChannels.length >= 3 ? heroData.risingChannels : [];
  // 브리핑 티저 — 실제 대시보드의 "오늘의 브리핑"과 같은 집계·같은 문구.
  // "지금 올라탈 영상"은 서버가 상승 속도순으로 준 풀의 상위 3개 고정(아래 보드 목록은 로테이션).
  const heroBriefing = heroData?.briefing || null;
  const heroBriefVideos = heroPool.slice(0, 3);
  const heroBriefingDate = new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });
  // status: "yes" | "partial" | "no"
  const compareRows = [
    ["떠오르는 Shorts만 골라 수집", "최근 3일 안에 조회수가 빠르게 늘기 시작한 영상만 국가별로 모읍니다.", "no", "yes"],
    ["실측 상승 속도", "스냅샷 비교로 '시간당 조회수 증가율'을 실측합니다. 단일 시점 조회수와 다릅니다.", "no", "yes"],
    ["가속 레이더 (급증 초기 감지)", "증가율의 변화(가속도)까지 측정해 순위가 오르기 전에 찾아냅니다.", "no", "yes"],
    ["영상 단위 성장 곡선 추적", "궁금한 영상을 추적하면 12시간마다 조회수를 기록해 실측 성장 곡선을 그립니다. 보드 순위에서 사라져도 기록은 계속 쌓입니다.", "no", "yes"],
    ["히든 채널 발굴", "구독자 대비 조회수 비율로 아직 안 알려진 채널을 찾습니다.", "no", "yes"],
    ["최근 30일 구독자·평균조회수 추이", "직접 측정한 최근 30일 기록을 그래프로 보여줍니다.", "no", "yes"],
    ["니치 포화도 (블루오션 판정)", "수요(평균 조회)와 공급(경쟁 영상 수)을 함께 봐서 진입할 니치를 알려줍니다.", "no", "yes"],
    ["API 키 설정 없이 바로 시작", "본인 YouTube API 키 발급 없이 로그인만으로 사용합니다.", "no", "yes"],
    ["즐겨찾기 자동 데일리 추적", "즐겨찾기한 채널은 접속하지 않아도 매일 자동으로 성장 기록이 쌓입니다.", "no", "yes"],
    ["히트 영상 공식 분석", "채널 평균 대비 몇 배의 조회수가 나왔는지 찾아 길이·시간대 등 공통점을 알려줍니다.", "partial", "yes"],
    ["채널 복제 전략 리포트", "업로드 주기·쇼츠 길이·제목 공식을 '따라하려면: 주 N회, X초'로 계량화합니다.", "no", "yes"],
    ["업로드 타이밍 분석", "요일·시간대별 평균 조회수로 조회수가 가장 잘 나오는 업로드 시간대를 찾습니다.", "partial", "yes"],
    ["떡상 브라우저 알림", "시간당 조회수 급상승 영상이 감지되면 브라우저 알림을 보냅니다.", "no", "yes"],
    ["시청자 반응 마이닝", "히트 영상 댓글의 키워드와 베스트 댓글에서 다음 콘텐츠 아이디어를 뽑습니다.", "no", "yes"],
    ["기회 점수 스코어링", "조회수·참여율·성장 추세·채널 규모를 함께 반영한 점수입니다.", "partial", "yes"],
    ["최근 영상 조회수 추이 차트", "쇼츠와 일반 영상을 구분해 최근 흐름을 시각화합니다.", "partial", "yes"],
    ["예상 Shorts 수익", "실제 RPM 구간 기반으로 보수적/평균/낙관 수익을 추정합니다.", "partial", "yes"],
    ["글로벌 트렌드 (한·일·미)", "같은 화면에서 국가만 바꿔 세 시장을 비교합니다.", "partial", "yes"],
    ["내 채널 진단 모드", "남의 채널 분석과 같은 데이터를 '내가 뭘 고칠지' 실행 항목으로 요약합니다.", "no", "yes"],
    ["채널 나란히 비교", "비교함에 담은 채널(최대 3개)의 핵심 지표를 한 표에서 비교합니다.", "partial", "yes"],
    ["주간 성장 리포트", "즐겨찾기 채널의 최근 7일 성장을 자동 요약합니다.", "no", "yes"],
    ["CSV 내보내기", "분석 결과를 CSV로 내려받아 스프레드시트에서 이어서 작업합니다. (Pro)", "partial", "yes"],
    ["월 1만원 이하 시작가", "1개월 9,900원부터, 길게 쓸수록 월 단가가 내려갑니다.", "no", "yes"],
  ];
  // 타블로이드 히어로 모션: 로드 시 줄마다 '탁' 찍히고(brut-stamp), 스크롤하면 두 줄이 서로 반대 방향으로 미끄러진다(2026-10-10 사용자 요청)
  const reduceHeroMotion = useReducedMotion();
  const { scrollY: heroScrollY } = useScrollProgress();
  const heroLine1X = useTransform(heroScrollY, [0, 700], ["0%", "-6%"]);
  const heroLine2X = useTransform(heroScrollY, [0, 700], ["0%", "5%"]);
  // 실제 반론 순서대로: 무료? → 데이터 믿을 수 있나? → 해외 보드? → 결제? → 환불? → 해지?
  // 환불·해지 문구는 LEGAL_CONTENT(환불정책·이용약관 제5조)와 같은 사실만 쓴다 — 어긋나면 약관이 우선이라 분쟁 소지
  const faqs = [
    ["무료로 써볼 수 있나요?", `네. 소셜 로그인만 하면 카드 등록 없이 3일 무료 체험을 시작할 수 있습니다 (계정당 1회, 하루 채널 분석 ${TRIAL_DAILY_ANALYSES}회). 체험이 끝나도 조회수 순위는 무료로 계속 볼 수 있고, 지금 조회수가 늘고 있는 영상과 가속 배지는 이용권에서 보여요.`],
    ["데이터는 어디서 오고, 얼마나 정확한가요?", "YouTube Data API가 공개하는 수치를 12시간마다 직접 스냅샷으로 저장합니다. 추정치가 아니라 그 시점에 유튜브가 공개한 실측값이고, 시간당 증가율은 두 스냅샷의 차이로 계산합니다."],
    ["일본과 미국 보드는 어떻게 쓰나요?", "Pro 플랜(월 24,900원부터)에서 한국·일본·미국 3개 시장을 같은 화면에서 볼 수 있습니다. 기간은 1·3·12개월 중 선택하며 길수록 월 단가가 내려갑니다."],
    ["결제는 어떻게 하나요?", "결제대행사 결제창에서 카드로 결제합니다. 카드 정보는 클립스코프에 저장되지 않고, 결제 승인과 동시에 액세스 코드가 자동 발급·등록되어 바로 사용할 수 있습니다."],
    ["환불은 어떻게 되나요?", `결제 후 7일 이내에 채널 분석을 한 번도 실행하지 않았다면 전액 환불됩니다. 7일 이내에 사용했다면 사용 일수만큼 일할 차감해 환불하고, 7일이 지나면 환불이 어렵습니다. ${SUPPORT_EMAIL}로 결제일과 주문번호를 보내주시면 영업일 3일 안에 회신합니다.`],
    ["해지는 어떻게 하나요?", "해지 절차가 없습니다. 1·3·12개월 기간제 이용권이라 자동 갱신이나 정기 결제가 없고, 기간이 끝나면 그대로 종료됩니다. 계속 쓰려면 그때 다시 결제하면 됩니다."],
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-6">
      {/* 히어로에는 landing-fade를 쓰지 않는다 — opacity:0에서 시작하면 첫 화면이 비어 보인다.
          스레드 인앱 브라우저 유입은 그 공백에서 이탈한다. 페이드는 아래 섹션들에만 남긴다. */}
      <section ref={introRef} className="relative flex min-h-[calc(100vh-88px)] flex-col justify-center overflow-hidden py-8">
        <div className="vp-noise" aria-hidden="true" />
        <div className="w-full">
          <p className="border-l-4 border-black pl-3 text-[13px] leading-5">3일 무료 체험 · 월 9,900원부터 · Pro는 한국·일본·미국 3개 시장</p>
          {/* 타블로이드 편집: 제목이 본문 여백을 뚫고 나가 화면 가장자리에 닿는다. 둘째 줄은 경보 주황 색 블록 위 흰 글자 */}
          <h1 className="-mx-4 mt-6 text-[clamp(3rem,13.5vw,11rem)] leading-[0.92] lg:-mx-6">
            <motion.span className="brut-stamp block px-4 lg:px-6" style={reduceHeroMotion ? undefined : { x: heroLine1X }}>인기 탭에 뜰 때쯤엔,</motion.span>
            <motion.span className="brut-stamp brut-stamp-2 mt-2 inline-block bg-[#FF3D00] px-4 text-white lg:px-6" style={reduceHeroMotion ? undefined : { x: heroLine2X }}>이미 늦었습니다</motion.span>
          </h1>
          <div className="mt-8 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
            <p className="max-w-xl text-[17px] leading-[1.6]">
              클립스코프는 조회수 총량이 아니라 조회수가 증가하는 속도를 분석합니다. 쇼츠 수만 개를 12시간마다 전부 다시 분석하여, 조회수가 폭발적으로 증가한 영상과 아직 안 알려진 채널을 먼저 보여드립니다.
            </p>
            <div className="flex flex-col items-start gap-3 md:items-end">
              <div className="flex flex-wrap gap-3">
                <button className="border-2 border-black bg-black px-6 py-4 text-base text-white hover:border-[#FF3D00] hover:bg-[#FF3D00]" onClick={() => onEnterApp("dashboard")}>
                  3일 무료 체험 시작
                </button>
                <button className="border-2 border-black bg-white px-6 py-4 text-base text-black hover:bg-black hover:text-white" onClick={() => pricingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  요금제 보기
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
                {!socialUser && (
                  <button className="brut-link underline underline-offset-4 hover:text-[#FF3D00]" onClick={onLoginOpen}>
                    이미 회원이세요? 로그인
                  </button>
                )}
                <button className="brut-link flex items-center gap-1.5 underline underline-offset-4 hover:text-[#FF3D00]" onClick={() => onEnterApp("top")}>
                  <Play className="size-3.5 fill-current" />
                  Shorts 300 데모 보기
                </button>
              </div>
            </div>
          </div>
        </div>
        <LandingLiveStrip />

        {/* 앱 미리보기는 실제 앱처럼 보여야 하므로 타블로이드 시스템에서 제외(brut-exempt)하고, 잡지에 오려 붙인 스크랩처럼 3px 프레임만 두른다. 등장은 페이드 대신 컷 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.01, delay: 0.35 }}
          className="brut-exempt brut-clip relative mt-10 w-full"
        >
          <button
            type="button"
            aria-label="이전 화면"
            className="absolute left-2 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center md:left-0 md:-translate-x-1/2 rounded-full border border-[var(--vp-border)] bg-[var(--vp-panel)] text-[var(--vp-text)] shadow-sm hover:bg-[var(--vp-hover)]"
            onClick={() => setHeroSlide((current) => (current - 1 + HERO_SLIDE_COUNT) % HERO_SLIDE_COUNT)}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="다음 화면"
            className="absolute right-2 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center md:right-0 md:translate-x-1/2 rounded-full border border-[var(--vp-border)] bg-[var(--vp-panel)] text-[var(--vp-text)] shadow-sm hover:bg-[var(--vp-hover)]"
            onClick={() => setHeroSlide((current) => (current + 1) % HERO_SLIDE_COUNT)}
          >
            <ChevronRight className="size-4" />
          </button>

          <div
            className="max-h-[640px] overflow-hidden rounded-2xl border backdrop-blur-xl md:max-h-none"
            style={{
              background: "var(--vp-glass)",
              borderColor: "var(--vp-glass-border)",
              boxShadow: "var(--vp-glass-shadow), inset 0 1px 0 0 var(--vp-glass-border)",
            }}
          >
            <div className="flex items-center justify-between border-b border-[var(--vp-border)] px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-md bg-[var(--vp-accent)] text-xs font-bold text-[var(--vp-on-accent)]">C</div>
                <div>
                  <div className="text-sm font-semibold text-[var(--vp-text)]">CLIPSCOPE Board</div>
                  <div className="text-xs text-[var(--vp-muted-text)]">한국 · 일본 · 미국 Shorts 후보</div>
                </div>
              </div>
              <div className="hidden items-center gap-2 rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-1.5 text-xs text-[var(--vp-muted-text)] sm:flex">
                <Search className="size-3.5" />
                드라마, 정치, 게임 태그로 검색
              </div>
            </div>
            <div className="grid lg:grid-cols-[148px_1fr]">
              {/* 모바일은 가로 탭 한 줄 — 세로 4개가 첫 화면에서 브리핑을 밀어냈다(2026-10-10 재채점) */}
              <div className="flex gap-1 overflow-x-auto border-b border-[var(--vp-border)] p-2 text-xs lg:block lg:border-b-0 lg:border-r lg:p-3">
                {HERO_SLIDES.map((item, index) => (
                  <button
                    type="button"
                    key={item}
                    className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-left transition-colors lg:mb-1 lg:w-full ${index === heroSlide ? "bg-[var(--vp-soft)] font-semibold text-[var(--vp-text)]" : "text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"}`}
                    onClick={() => index < HERO_SLIDE_COUNT && setHeroSlide(index)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="overflow-hidden p-4">
                <AnimatePresence mode="wait" initial={false}>
                  {heroSlide === 0 ? (
                    <motion.div
                      key="shorts300"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.25 }}
                    >
                      {/* 스탯 박스("보드 노출/최신 범위/Pro 국가")는 설정값이지 가치가 아니었다(8/29).
                          실제 대시보드의 "오늘의 브리핑"을 같은 집계·같은 문구로 그대로 보여준다 —
                          미리보기의 목표는 UI 소개가 아니라 '가입하면 이 판단을 매일 받는다'는 증명. */}
                      <div className="overflow-hidden rounded-md border border-[var(--vp-border)]">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--vp-text)]">
                            <Zap className="size-3.5 text-[var(--vp-accent)]" />
                            오늘의 브리핑
                            <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--vp-accent)]">{heroBriefingDate}</span>
                          </div>
                          <span className="hidden text-[10px] text-[var(--vp-muted-text)] sm:block">오늘 뭐 올리지 — 수집 데이터 기반 3줄 요약</span>
                        </div>
                        <div className="grid gap-px bg-[var(--vp-border)] sm:grid-cols-3">
                          <div className="bg-[var(--vp-panel)] p-3">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--vp-muted-text)]">지금 올라탈 영상</div>
                            {heroBriefVideos.length ? (
                              <ul className="mt-1.5 space-y-1.5">
                                {heroBriefVideos.map((video) => (
                                  <li key={video.videoId} className="text-xs">
                                    <div className="truncate font-semibold text-[var(--vp-text)]" title={video.title}>{video.title}</div>
                                    <span className="text-[11px] font-bold text-[var(--vp-accent)]">
                                      +{fmtCompact(video.viewsPerHour)}/시간{video.accelerating ? " · 가속 중" : ""}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-1.5 text-[11px] text-[var(--vp-muted-text)]">오늘 수집분을 집계하는 중입니다.</p>
                            )}
                          </div>
                          <div className="bg-[var(--vp-panel)] p-3">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--vp-muted-text)]">진입할 니치</div>
                            {heroBriefing?.blueNiches?.length ? (
                              <ul className="mt-1.5 space-y-1.5">
                                {heroBriefing.blueNiches.map((trend) => (
                                  <li key={trend.label} className="text-xs">
                                    <span className="font-semibold text-[var(--vp-text)]">{trend.label}</span>
                                    <span className="ml-1.5 rounded-md bg-[var(--vp-info-soft)] px-1 py-px text-[9px] font-bold text-[var(--vp-info)]">블루오션</span>
                                    <div className="text-[11px] text-[var(--vp-muted-text)]">평균 {fmtCompact(trend.avgThisWeek)}회 · 경쟁 {trend.countThisWeek}개</div>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-1.5 text-[11px] text-[var(--vp-muted-text)]">이번 주 블루오션 판정을 집계하는 중입니다.</p>
                            )}
                          </div>
                          <div className="bg-[var(--vp-panel)] p-3">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--vp-muted-text)]">먹히는 소재</div>
                            {heroBriefing?.topTopics?.length ? (
                              <ul className="mt-1.5 space-y-1.5">
                                {heroBriefing.topTopics.map((topic) => (
                                  <li key={topic.word} className="text-xs">
                                    <span className="font-semibold text-[var(--vp-text)]">{topic.word}</span>
                                    <div className="text-[11px] text-[var(--vp-muted-text)]">최고 {fmtCompact(topic.maxViews)}회 · 채널 {topic.channelCount}곳에서 검증</div>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-1.5 text-[11px] text-[var(--vp-muted-text)]">수집 제목에서 소재를 집계하는 중입니다.</p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 overflow-hidden rounded-md border border-[var(--vp-border)]">
                        {heroVideos.length >= 3 ? (
                          <>
                            <div className="flex items-center gap-1.5 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-1.5 text-[10px] font-semibold text-[var(--vp-muted-text)]">
                              지금 실제 보드 — 실측 상승 속도 순
                            </div>
                            {heroVideos.map((video, index) => (
                              <motion.div
                                key={`${heroBoardStart}-${video.videoId}`}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.35, delay: index * 0.07 }}
                                className="flex items-center gap-3 border-b border-[var(--vp-border)] px-3 py-2.5 last:border-b-0"
                              >
                                <div className="text-sm font-semibold text-[var(--vp-accent)]">{heroBoardStart + index + 1}</div>
                                {/* 첫 화면 안의 이미지 — lazy는 반대로 첫 그림을 늦춘다 (9/4 감사) */}
                                <img className="aspect-video w-14 shrink-0 rounded-md object-cover" src={video.thumbnail} alt="" decoding="async" fetchPriority="high" />
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-semibold text-[var(--vp-text)]">{video.title}</div>
                                  <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--vp-muted-text)]">
                                    <span className="max-w-24 truncate">{video.channelTitle}</span>
                                    {video.viewCount > 0 && <span>조회 {fmtCompact(video.viewCount)}</span>}
                                    {video.accelerating && (
                                      <span className="flex items-center gap-0.5 rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-px text-[10px] font-bold text-[var(--vp-accent)]">
                                        <Zap className="size-2.5" />가속
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="shrink-0 text-sm font-bold text-[var(--vp-accent)]">+{fmtCompact(video.viewsPerHour)}/시간</div>
                              </motion.div>
                            ))}
                          </>
                        ) : (
                          [
                            ["드라마 쇼츠 급상승", "조회/구독 18.2%", "96점"],
                            ["정치 채널 반응 증가", "최근 업로드 12개", "89점"],
                            ["게임 Shorts 반복 조회", "예상 수익 상승", "82점"],
                          ].map(([title, meta, score], index) => (
                            <div key={title} className="grid grid-cols-[32px_1fr_auto] items-center gap-3 border-b border-[var(--vp-border)] px-3 py-3 last:border-b-0">
                              <div className="text-sm font-semibold text-[var(--vp-accent)]">{index + 1}</div>
                              <div>
                                <div className="text-sm font-semibold text-[var(--vp-text)]">{title}</div>
                                <div className="mt-1 text-xs text-[var(--vp-muted-text)]">{meta}</div>
                              </div>
                              <div className="text-sm font-semibold text-[var(--vp-text)]">{score}</div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  ) : heroSlide === 1 ? (
                    <motion.div
                      key="channel-analysis"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="grid gap-3 sm:grid-cols-3">
                        {(heroChannel
                          ? [
                              ["구독자", fmtCompact(heroChannel.subscriberCount)],
                              ["평균 조회", fmtCompact(heroChannel.avgViews)],
                              ["조회/구독", `${heroChannel.viewSubRatio}%`],
                            ]
                          : [
                              ["구독자", "12.4만"],
                              ["조회/구독", "340%"],
                              ["기회 점수", "92점"],
                            ]
                        ).map(([label, value]) => (
                          <div key={label} className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] p-3">
                            <div className="text-xs text-[var(--vp-muted-text)]">{label}</div>
                            <div className="mt-1 text-lg font-semibold text-[var(--vp-text)]">{value}</div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 overflow-hidden rounded-md border border-[var(--vp-border)]">
                        {heroChannel && (
                          <div className="flex items-center gap-1.5 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-1.5 text-[10px] font-semibold text-[var(--vp-muted-text)]">
                            실제 발견 채널 — {heroChannel.title}
                          </div>
                        )}
                        {(heroChannel
                          ? [
                              ["조회/구독 비율", `구독자보다 ${Math.max(Math.round(heroChannel.viewSubRatio / 100), 1)}배 많은 평균 조회`, Math.min(heroChannel.viewSubRatio, 100)],
                              ["7일 구독자 증가", heroChannel.deltaSubs7d > 0 ? `+${fmtCompact(heroChannel.deltaSubs7d)}명 (자체 스냅샷 실측)` : "스냅샷 축적 중", Math.min(Math.max(heroChannel.deltaSubs7d / 50, 8), 100)],
                              ["평균 조회수", `최근 수집 영상 평균 ${fmtCompact(heroChannel.avgViews)}회`, Math.min(heroChannel.avgViews / 10000, 100)],
                            ]
                          : [
                              ["상승 지표", "최근 급상승 중", 88],
                              ["참여율", "좋아요 4.1%", 82],
                              ["쇼츠 비중", "최근 영상 72%", 76],
                            ]
                        ).map(([title, meta, width]) => (
                          <div key={title} className="border-b border-[var(--vp-border)] px-3 py-3 last:border-b-0">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-semibold text-[var(--vp-text)]">{title}</span>
                            </div>
                            <div className="mt-1 flex items-center justify-between">
                              <span className="text-xs text-[var(--vp-muted-text)]">{meta}</span>
                            </div>
                            <div className="mt-2 h-1.5 rounded-full bg-[var(--vp-soft)]">
                              <div className="h-1.5 rounded-full bg-[var(--vp-accent)]" style={{ width: `${width}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="favorites"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="grid gap-3 sm:grid-cols-3">
                        {(heroRising.length
                          ? [
                              ["채널 풀", `${fmtCompact(heroData?.channelPoolCount || 0)}개`],
                              ["스냅샷", "매일 자동"],
                              ["기준", "최근 3일"],
                            ]
                          : [
                              ["즐겨찾기", "3개"],
                              ["평균 기회점수", "84점"],
                              ["최근 저장", "2일 전"],
                            ]
                        ).map(([label, value]) => (
                          <div key={label} className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] p-3">
                            <div className="text-xs text-[var(--vp-muted-text)]">{label}</div>
                            <div className="mt-1 text-lg font-semibold text-[var(--vp-text)]">{value}</div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 overflow-hidden rounded-md border border-[var(--vp-border)]">
                        {heroRising.length ? (
                          <>
                            <div className="flex items-center gap-1.5 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-1.5 text-[10px] font-semibold text-[var(--vp-muted-text)]">
                              지금 급상승 중인 채널 — 즐겨찾기하면 자동 추적
                            </div>
                            {heroRising.map((channel) => (
                              <div key={channel.title} className="flex items-center gap-3 border-b border-[var(--vp-border)] px-3 py-3 last:border-b-0">
                                {channel.thumbnail ? (
                                  <img className="size-8 shrink-0 rounded-full object-cover" src={channel.thumbnail} alt="" loading="lazy" />
                                ) : (
                                  <div className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--vp-accent)] text-xs font-bold text-[var(--vp-on-accent)]">
                                    {(channel.title || "?").slice(0, 1)}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-semibold text-[var(--vp-text)]">{channel.title}</div>
                                  <div className="mt-1 text-xs text-[var(--vp-muted-text)]">구독 {fmtCompact(channel.subscriberCount)}</div>
                                </div>
                                <div className="shrink-0 text-sm font-bold text-[var(--vp-accent)]">+{fmtCompact(channel.deltaViews)}회 <span className="text-[10px] font-semibold text-[var(--vp-muted-text)]">/3일</span></div>
                              </div>
                            ))}
                          </>
                        ) : (
                          [
                            ["뷰포인트 클립", "기회 91점 · 07.02", "V"],
                            ["트렌드정리소", "기회 87점 · 06.29", "T"],
                            ["숏폼연구소", "기회 79점 · 06.25", "숏"],
                          ].map(([title, meta, initial]) => (
                            <div key={title} className="flex items-center gap-3 border-b border-[var(--vp-border)] px-3 py-3 last:border-b-0">
                              <div className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--vp-accent)] text-xs font-bold text-[var(--vp-on-accent)]">{initial}</div>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-semibold text-[var(--vp-text)]">{title}</div>
                                <div className="mt-1 text-xs text-[var(--vp-muted-text)]">{meta}</div>
                              </div>
                              <ChevronRight className="size-4 shrink-0 text-[var(--vp-muted-text)]" />
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div className="border-t border-[var(--vp-border)] px-4 py-2.5 text-xs leading-5 text-[var(--vp-muted-text)]">
              {heroSlide === 0 ? (
                <><b className="text-[var(--vp-text)]">대시보드</b> — 목업이 아니라 지금 실제 화면입니다. 가입하면 "오늘 뭐 올리지"의 답을 매일 이 브리핑으로 받습니다.</>
              ) : heroSlide === 1 ? (
                <><b className="text-[var(--vp-text)]">채널 분석</b> — 히트 공식, 예상 수익, 따라하기 레시피와 제목 공식이 나옵니다.</>
              ) : (
                <><b className="text-[var(--vp-text)]">즐겨찾기</b> — 접속하지 않아도 매일 자동으로 성장 기록이 쌓입니다.</>
              )}
            </div>
          </div>

          {/* 점 인디케이터는 사이드 탭·화살표와 중복이라 삭제(2026-10-10 재채점 2라운드) */}
        </motion.div>
      </section>

      <LandingDiscoverTeaser onEnterApp={onEnterApp} />

      <HitArchiveSection />

      <section className="landing-fade border-t border-[var(--vp-border)] py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">How it works</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)]">사용 흐름</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-4">
          {[
            {
              number: "1",
              title: "소셜 로그인",
              text: "카카오·구글·네이버 계정으로 3초면 시작합니다.",
              artifact: (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FEE500] px-2.5 py-1.5 text-[11px] font-bold text-black/85">
                  <span className="grid size-3.5 place-items-center rounded-full bg-black/85 text-[8px] font-black text-[#FEE500]">K</span>
                  카카오로 시작
                </span>
              ),
            },
            {
              number: "2",
              title: "3일 무료 체험",
              text: "카드 등록 없이 체험 코드가 자동 발급됩니다.",
              artifact: (
                <span className="inline-flex items-center rounded-md border-2 border-dashed border-black px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-wide text-[var(--vp-accent)]">
                  CS-XXXX-XXXX-XXXX
                </span>
              ),
            },
            {
              number: "3",
              title: "신호 포착",
              text: "보드·태그별 인기·소재 검색에서 지금 조회수가 늘고 있는 소재를 찾습니다.",
              artifact: (
                <span className="inline-flex items-center gap-1 bg-[#FF3D00] px-2.5 py-1.5 text-[11px] font-bold text-white">
                  <TrendingUp className="size-3" />시간당 +9천 <Zap className="ml-0.5 size-3" />
                </span>
              ),
            },
            {
              number: "4",
              title: "분석하고 추적",
              text: "채널을 분석해 따라하기 레시피를 얻고, 영상을 추적합니다.",
              artifact: (
                <span className="inline-flex items-center gap-1.5 border-2 border-black px-2.5 py-1.5 text-[11px] font-bold text-[var(--vp-muted-text)]">
                  <Search className="size-3" />@channel 분석
                  <Bookmark className="size-3" />
                </span>
              ),
            },
          ].map((step, index, all) => (
            <div key={step.title}>
              {/* 타블로이드: 번호는 괘선 아래 큰 활자. 연결선·동그라미 없음 */}
              <div className="border-t-[3px] border-black pt-3">
                <div className="brut-num text-[clamp(2.5rem,5vw,4rem)] leading-none text-[#FF3D00]">{String(step.number).padStart(2, "0")}</div>
              </div>
              <h3 className="mt-4 text-xl leading-tight">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-6">{step.text}</p>
              <div className="mt-3" aria-hidden="true">{step.artifact}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="features" ref={featuresRef} className="landing-fade relative scroll-mt-24 overflow-hidden border-t border-[var(--vp-border)] py-16">
        <div aria-hidden="true" className="landing-ambient" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">Only in CLIPSCOPE</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)] [text-wrap:balance]">CLIPSCOPE만 할 수 있는 것</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-[1.6]">
          스냅샷을 직접 쌓아 만드는, 남들이 계산할 수 없는 신호들.
        </p>

        <div className="mt-10 grid gap-4 lg:grid-cols-5">
          {/* 1. 실측 모멘텀 — 대표 카드 (넓게). flex-col: 곡선을 카드 바닥에 붙여 남는 높이를 흡수 */}
          <div className="group flex flex-col rounded-xl border-[3px] border-black bg-white p-6 transition hover:border-[#FF3D00] lg:col-span-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 border-2 border-black px-2 py-0.5 text-[11px] font-bold">
                <TrendingUp className="size-3" />시간당 +5.5천
              </span>
              <span className="flex items-center gap-1 bg-[#FF3D00] px-2 py-0.5 text-[11px] font-bold text-white">
                <Zap className="size-3" />가속 중
              </span>
              <span className="text-[11px] text-[var(--vp-muted-text)]">← 실제 보드에 표시되는 배지</span>
            </div>
            <h3 className="mt-4 text-xl leading-tight">조회수가 급증하기 시작한 영상을 먼저 찾아냅니다</h3>
            <p className="mt-2 max-w-md text-[15px] leading-6">
              12시간마다 직접 측정한 조회수 증가 속도 — 순위가 오르기 전에 보입니다.
            </p>
            {/* 12시간 간격 실측점이 찍힌 가속 곡선. viewBox를 실제 렌더 비율(~680×130)에 맞춰야
                preserveAspectRatio="none"에서 점이 타원으로 늘어나지 않는다 (320×64 시절의 실패 원인) */}
            <svg viewBox="0 0 680 130" className="mt-auto h-28 w-full pt-6" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M0,116 C110,113 210,105 300,90 C390,75 470,52 550,30 C595,18 640,10 668,7"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="square"
                vectorEffect="non-scaling-stroke"
              />
              {[[130, 111], [260, 96], [390, 75], [520, 38]].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="4" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
              ))}
              <circle cx="668" cy="7" r="6" fill="#FF3D00" />
            </svg>
            <div className="mt-2 flex justify-between text-[11px] font-semibold">
              <span>48시간 전</span>
              <span>12시간 간격 실측 스냅샷</span>
              <span className="text-[#FF3D00]">지금</span>
            </div>
          </div>

          {/* 2. 쌓이는 자체 데이터 */}
          <div className="group rounded-xl border-[3px] border-black bg-white p-6 transition hover:border-[#FF3D00] lg:col-span-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--vp-muted-text)]">
              매일 자동 스냅샷 기록 중
            </div>
            <h3 className="mt-4 text-xl leading-tight">YouTube가 안 주는 성장 그래프</h3>
            <p className="mt-2 text-[15px] leading-6">
              즐겨찾기만 해두면 접속 안 해도 매일 쌓입니다.
            </p>
            {/* 성장 곡선 — "YouTube가 안 주는 성장 그래프"를 글자 그대로 그린다. 값은 개념 예시(실데이터 아님), 축 라벨로 의미를 못 박는다 */}
            <div className="mt-5" aria-hidden="true">
              <svg viewBox="0 0 320 120" className="h-28 w-full" preserveAspectRatio="none">
                <line x1="0" y1="119" x2="320" y2="119" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <polyline points="0,110 32,104 64,106 96,94 128,88 160,76 192,70 224,52 256,40 288,22 318,10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="miter" vectorEffect="non-scaling-stroke" />
                <circle cx="318" cy="10" r="6" fill="#FF3D00" />
              </svg>
              <div className="mt-2 flex items-baseline justify-between text-[11px] font-semibold text-[var(--vp-muted-text)]">
                <span>즐겨찾기한 날</span>
                <span>하루 1점 · 조회수 추이</span>
                <span className="text-[#FF3D00]">30일 뒤</span>
              </div>
            </div>
          </div>

          {/* 3. 진입 판단 */}
          <div className="group rounded-xl border-[3px] border-black bg-white p-6 transition hover:border-[#FF3D00] lg:col-span-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="bg-[#FF3D00] px-2.5 py-1 text-[11px] font-bold text-white">먹방 블루오션</span>
              <span className="border-2 border-black px-2.5 py-1 text-[11px] font-bold">게임 레드오션</span>
              <span className="border-2 border-black px-2.5 py-1 text-[11px] font-bold">드라마 공급과잉</span>
            </div>
            <h3 className="mt-4 text-xl leading-tight">어디에 진입할지 판정까지</h3>
            <p className="mt-2 text-[15px] leading-6">
              아무 소재나 검색하면 실측 성적표가 나옵니다.
            </p>
            <div className="mt-4 flex items-center gap-2 border-2 border-black px-3 py-2 text-[13px]" aria-hidden="true">
              <Search className="size-3.5 shrink-0" />
              <span className="truncate">&ldquo;참교육&rdquo; — 영상 25개 · 평균 25.8만회 · <b className="text-[#FF3D00]">이번 주 +296%</b></span>
            </div>
          </div>

          {/* 4. 따라하기 레시피 */}
          <div className="group rounded-xl border-[3px] border-black bg-white p-6 transition hover:border-[#FF3D00] lg:col-span-3">
            <h3 className="text-xl leading-tight">&lsquo;뭘 따라 해야 하나&rsquo;에 바로 답합니다</h3>
            <p className="mt-2 max-w-md text-[15px] leading-6">
              터진 영상의 공통점을 계량화 — 제목 공식까지.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3" aria-hidden="true">
              <div className="border-2 border-black px-3 py-2.5">
                <div className="text-[11px] text-[var(--vp-muted-text)]">업로드 공식</div>
                <div className="mt-0.5 text-sm font-bold text-[var(--vp-text)]">주 4.2회 · 38초</div>
              </div>
              <div className="border-2 border-black px-3 py-2.5">
                <div className="text-[11px] text-[var(--vp-muted-text)]">터진 제목 패턴</div>
                <div className="mt-0.5 text-sm font-bold text-[var(--vp-text)]">히트의 80%가 숫자형</div>
              </div>
              <div className="border-2 border-black px-3 py-2.5">
                <div className="text-[11px] text-[var(--vp-muted-text)]">최적 슬롯</div>
                <div className="mt-0.5 text-sm font-bold text-[var(--vp-text)]">일요일 21시</div>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-[15px] leading-6">
          이 밖에도 시청자 반응 마이닝 · 업로드 타이밍 · 내 채널 진단 · 주간 성장 리포트 · 떡상 알림 —
          바로 아래 비교표에서 전체 항목을 확인하세요.
        </p>
      </section>

      <section className="landing-fade border-t border-[var(--vp-border)] py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">Comparison</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)] [text-wrap:balance]">다른 분석 툴과 비교해보세요</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-[1.6]">
          종합 리포트형 툴이 놓치는 &ldquo;아직 안 커진 기회&rdquo;를 찾는 데 집중했습니다.
        </p>
        {/* 표는 UI 컴포넌트가 아니라 잡지 지면처럼: 3px 괘선, 아이콘 대신 글자 */}
        <div className="mt-10 overflow-x-auto border-y-[3px] border-black">
          <div className="md:min-w-[560px]">
            <div className="hidden grid-cols-[minmax(200px,1.4fr)_1fr_1fr] border-b-2 border-black py-3 text-[15px] md:grid">
              <div className="brut-display">항목</div>
              <div className="brut-display text-center">일반 분석툴</div>
              <div className="brut-display text-center text-[#FF3D00]">CLIPSCOPE</div>
            </div>
            {(showAllCompare ? compareRows : compareRows.slice(0, 7)).map(([title, detail, others, viewpick]) => (
              <div key={title} className="grid grid-cols-1 gap-2 border-b border-black py-4 last:border-b-0 md:grid-cols-[minmax(200px,1.4fr)_1fr_1fr] md:items-center md:gap-0">
                <div>
                  <div className="text-[15px] font-bold">{title}</div>
                  <div className="mt-1 text-[13px] leading-5">{detail}</div>
                </div>
                <CompareMark status={others} className="hidden md:block" />
                <CompareMark status={viewpick} highlight className="hidden md:block" />
                {/* 모바일: 두 열을 한 줄로 */}
                <div className="flex items-baseline gap-5 text-[13px] md:hidden">
                  <span>일반 분석툴 <CompareMark status={others} compact /></span>
                  <span>CLIPSCOPE <CompareMark status={viewpick} highlight compact /></span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6">
          <button
            className="border-2 border-black bg-white px-6 py-4 text-base text-black hover:bg-black hover:text-white"
            onClick={() => setShowAllCompare((current) => !current)}
          >
            {showAllCompare ? "접기" : `전체 ${compareRows.length}개 항목 모두 보기`}
          </button>
        </div>
      </section>

      <section id="pricing" ref={pricingRef} className="landing-fade scroll-mt-24 border-t border-[var(--vp-border)] py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">Pricing</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)]">요금제</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-[1.6]">기간이 길수록 월 단가가 내려갑니다. 결제 후 7일 이내 미사용 시 전액 환불됩니다.</p>

        <PricingCards />
      </section>

      <section id="faq" ref={faqRef} className="landing-fade scroll-mt-24 border-t border-[var(--vp-border)] py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--vp-accent)]">FAQ</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] text-[var(--vp-text)]">자주 묻는 질문</h2>
        {/* 88px 제목 다음이 바로 14px였다 → Anton 번호 + 제목 서체 질문 + 괘선 행으로 중간 층을 만든다 (2026-10-10 재채점) */}
        <ol className="mt-10 border-t-[3px] border-black">
          {faqs.map(([question, answer], index) => (
            <li key={question} className="grid gap-2 border-b border-black py-5 md:grid-cols-[72px_minmax(0,1fr)_minmax(0,1.4fr)] md:gap-6">
              <span className="brut-num text-[clamp(1.75rem,3vw,2.5rem)] leading-none text-[#FF3D00]">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="text-xl leading-tight">{question}</h3>
              <p className="text-[15px] leading-7">{answer}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 마감 포스터: 페이지에서 유일하게 중앙 정렬이던 블록 → 좌측 정렬 + 주황 전면(제목처럼 여백을 뚫고 나감).
          색 반전 규칙은 index.css .brut-poster (2026-10-10 재채점) */}
      <section className="brut-poster landing-fade relative -mx-4 overflow-hidden px-4 py-16 md:py-20 lg:-mx-6 lg:px-6">
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em]">START NOW</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl lg:text-5xl lg:leading-[1.1] [text-wrap:balance]">다음 떡상은 남들보다 먼저 보세요</h2>
          <p className="mt-4 max-w-xl text-[17px] leading-[1.6]">
            지금 이 순간에도 수집기는 떠오르는 Shorts와 채널 성장 기록을 쌓고 있습니다.
            카드 등록 없이 소셜 로그인만으로 3일 무료 체험을 시작할 수 있습니다.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <button
              className="border-2 border-black bg-black px-6 py-4 text-base text-white hover:border-white hover:bg-white hover:text-black"
              onClick={() => onEnterApp("dashboard")}
            >
              3일 무료 체험 시작
            </button>
            <button
              className="border-2 border-white bg-transparent px-6 py-4 text-base text-white hover:bg-white hover:text-black"
              onClick={() => pricingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              요금제 보기
            </button>
          </div>
        </div>
      </section>

      <SiteFooter onIntro={() => introRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} onLegal={onLegal} />
    </main>
  );
}

function pricingMath(planKey) {
  const plan = PAYPLE_PLANS[planKey];
  const originalTotal = plan.monthlyListPrice * plan.months;
  const discountPercent = originalTotal > plan.amount ? Math.round(((originalTotal - plan.amount) / originalTotal) * 100) : 0;
  const monthlyEquivalent = Math.round(plan.amount / plan.months);
  return { plan, originalTotal, discountPercent, monthlyEquivalent };
}

function PricingFeatureList({ features }) {
  return (
    // 체크 아이콘 리스트 → 괘선 행(지면처럼). 색은 카드 글자색을 그대로 물려받는다(반전 카드는 흰 괘선)
    <ul className="mt-6 border-t-2 border-current">
      {features.map((feature) => (
        <li key={feature} className="border-b border-current py-2.5 text-[15px]">
          {feature}
        </li>
      ))}
    </ul>
  );
}

// 적중 아카이브 배수 카운트업 — 화면에 들어오는 순간 0에서 값까지 0.9초 만에 치솟고 마지막에 탁 멈춘다.
// 부드러운 페이드가 아니라 "숫자가 올라가는 장면"을 보여주는 게 목적(타블로이드 편집 시스템). 동작 줄이기 설정이면 즉시 최종값.
// 적중 아카이브는 채널당 하나만(배수 높은 것). 같은 시리즈 썸네일이 줄지어 보이면 아카이브가 아니라 한 채널 광고처럼 읽힌다(2026-10-10 사용자 피드백)
// ISO(UTC) → "10월 10일 21:05" (KST). 랜딩 데이트라인 전용 — 분 단위까지만, 초·연도 없음
function fmtKstDateline(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.month}월 ${parts.day}일 ${parts.hour}:${parts.minute}`;
}

function dedupeHitsByChannel(hits) {
  const seen = new Set();
  return hits.filter((hit) => {
    const key = hit.channelTitle || hit.url;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function CountUp({ value, decimals = 1, duration = 900, className = "", suffix = "" }) {
  const target = Number(value) || 0;
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (reduce) {
        setShown(target);
        setDone(true);
        return;
      }
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 4); // 초반에 빠르게 치솟고 끝에서 급제동
        setShown(target * eased);
        if (t < 1) raf = requestAnimationFrame(tick);
        else {
          setShown(target);
          setDone(true);
        }
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, duration]);
  return (
    <span ref={ref} className={`${className} ${done ? "brut-slam" : ""}`}>
      {shown.toFixed(decimals)}{suffix}
    </span>
  );
}

function CompareMark({ status, highlight = false, compact = false, className = "" }) {
  // 타블로이드 편집 시스템: 체크·X 아이콘 대신 글자로 말한다. compact는 모바일 한 줄용
  const label = status === "yes" ? "있음" : status === "partial" ? "일부" : "없음";
  const tone = status === "yes" ? (highlight ? "brut-display text-[#FF3D00]" : "brut-display") : status === "partial" ? "font-bold" : "";
  if (compact) return <span className={`${tone} ${status === "yes" ? "text-base" : "text-[13px]"} ml-1`}>{label}</span>;
  return <div className={`text-center ${tone} ${status === "yes" ? "text-xl" : "text-[13px]"} ${className}`}>{label}</div>;
}

function PricingCards() {
  // 기간 선택을 카드별 → 전역 토글로 통일: 한 번 누르면 두 카드가 같이 바뀌어 비교가 된다.
  // 기본 1개월 — 최저 약정을 기본값으로 두는 게 정직하다(연 단위 기본은 다크패턴 냄새).
  const [duration, setDuration] = useState("1m");
  return (
    <>
      <div className="mt-10 flex">
        <div className="flex border-[3px] border-black bg-white p-1">
          {PLAN_DURATIONS.map((item) => {
            // 티어별 할인율이 달라(예: 3개월 Starter -9% vs Pro -10%) 토글엔 "최대"로 표기.
            // 정확한 수치는 카드 안 가격 옆에 어차피 표시된다.
            const maxDiscount = Math.max(
              pricingMath(`starter-${item.key}`).discountPercent,
              pricingMath(`pro-${item.key}`).discountPercent,
            );
            const active = duration === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-[var(--vp-accent)] text-[var(--vp-on-accent)]"
                    : "text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                }`}
                onClick={() => setDuration(item.key)}
              >
                {item.label}
                {maxDiscount > 0 && (
                  <span className={`ml-1.5 text-[13px] ${active ? "text-white" : "text-[#FF3D00]"}`}>
                    최대 -{maxDiscount}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-5 grid items-stretch gap-4 md:grid-cols-2">
        <TierPricingCard tierKey="starter" duration={duration} />
        <TierPricingCard tierKey="pro" duration={duration} />
      </div>
    </>
  );
}

function TierPricingCard({ tierKey, duration }) {
  const info = PLAN_TIER_INFO[tierKey];
  const planKey = `${tierKey}-${duration}`;
  const { plan, originalTotal, discountPercent, monthlyEquivalent } = pricingMath(planKey);
  return (
    // 타블로이드 편집: SaaS 카드 템플릿(체크 리스트·배지) 대신 3px 프레임, 가격은 Anton 주황, 추천 티어는 카드 자체를 흑백 반전 (2026-10-10 재채점)
    <div className={`relative flex h-full flex-col border-[3px] border-black p-6 md:p-8 ${info.recommended ? "bg-black text-white" : "bg-white text-black"}`}>
      {info.recommended && (
        <span className="absolute right-6 top-6 bg-[#FF3D00] px-2 py-1 text-[11px] font-bold text-white md:right-8 md:top-8">추천</span>
      )}
      <h3 className="text-[clamp(1.75rem,2.5vw,2.25rem)] leading-none">{info.title}</h3>
      <p className="mt-2 text-sm">{info.tagline}</p>

      <div className="mt-6">
        <div className={`text-sm line-through ${discountPercent > 0 ? "" : "invisible"}`}>
          {discountPercent > 0 ? fmtWon(originalTotal) : "-"}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3">
          {/* NumberFlow: 기간 전환 시 금액이 자릿수별로 굴러가며 바뀐다 — 이 섹션의 핵심 인터랙션 */}
          <span className="brut-num text-[clamp(3rem,6vw,5.5rem)] leading-none text-[#FF3D00]">
            <NumberFlow value={plan.amount} format={{ maximumFractionDigits: 0 }} locales="ko-KR" />원
          </span>
          {discountPercent > 0 && <span className="brut-num text-2xl text-[#FF3D00]">-{discountPercent}%</span>}
        </div>
        <div className="mt-2 text-[13px]">월 {fmtWon(monthlyEquivalent)} 환산 · {plan.regions}</div>
      </div>

      <div className="flex-1">
        <PricingFeatureList features={info.features} />
      </div>

      {/* 그로블 과도기: 결제하기 → /purchase 진입 페이지(그로블 결제창 연결).
          페이플 실키 설정 후 <PayplePaymentButton planKey={planKey} className="mt-6" />로 복귀 */}
      <a
        href={`/purchase?plan=${planKey}`}
        className={`brut-display mt-8 block border-2 px-4 py-4 text-center text-base transition ${
          info.recommended
            ? "border-white bg-white text-black hover:border-[#FF3D00] hover:bg-[#FF3D00] hover:text-white"
            : "border-black bg-black text-white hover:border-[#FF3D00] hover:bg-[#FF3D00]"
        }`}
      >
        결제하기
      </a>
    </div>
  );
}

function loadPaypleSdk() {
  if (window.PaypleCpayAuthCheck) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${PAYPLE_SCRIPT_SRC}"]`);
    if (existingScript) {
      existingScript.addEventListener("load", resolve, { once: true });
      existingScript.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = PAYPLE_SCRIPT_SRC;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Payple SDK를 불러오지 못했습니다."));
    document.head.appendChild(script);
  });
}

function LoginModal({ open, user, lastProvider, providers, reason, onClose, onLogin, onLogout, handoff = "", onReopenHandoff, onCancelHandoff }) {
  const cardRef = useRef(null);

  // 열리면 카드 안 첫 요소로 포커스를 옮기고, 닫히면 열기 전 자리로 돌려준다.
  // Tab이 뒤쪽 페이지로 새면 화면에 안 보이는 곳을 더듬게 되므로 카드 안에서 순환시킨다.
  // (ESC 닫기는 App의 closeOnEscape 핸들러가 이미 처리한다)
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const focusables = () =>
      Array.from(
        cardRef.current?.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) || []
      ).filter((el) => !el.disabled && el.getClientRects().length > 0);

    focusables()[0]?.focus();

    function trapTab(event) {
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", trapTab);
    return () => {
      window.removeEventListener("keydown", trapTab);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      {/* 배경은 클릭해서 닫는 용도뿐 — 화면 전체를 덮는 button은 탭 순서만 어지럽힌다 */}
      <div
        className="login-modal-backdrop absolute inset-0 bg-black/35"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label="로그인"
        className="login-modal-card relative z-10 w-full max-w-[448px]"
      >
        <button
          type="button"
          className="absolute right-3 top-3 z-20 grid size-8 place-items-center rounded-md text-sm text-[var(--vp-muted-text)] hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]"
          aria-label="로그인 닫기"
          onClick={onClose}
        >
          ×
        </button>
        <SocialLoginPanel
          user={user}
          lastProvider={lastProvider}
          providers={providers}
          reason={reason}
          onLogin={onLogin}
          onLogout={onLogout}
          variant="modal"
          handoff={handoff}
          onReopenHandoff={onReopenHandoff}
          onCancelHandoff={onCancelHandoff}
        />
      </div>
    </div>
  );
}

// SNS 앱 안에서 열린 브라우저인지 판별한다.
//
// 왜: 유입의 대부분이 스레드 인앱 브라우저인데, 거기서는 카카오 계정 세션이 없어
// 아이디·비밀번호를 직접 쳐야 하고 카카오톡 앱 연동도 안 된다. 2026-08-04 실측에서
// 카카오 클릭 3건 → 성공 0건이었고, 세 명 다 5초~2분 헤매다 구글로 갈아타 가입했다.
// (구글 클릭 5건 → 성공 4건)
//
// 카카오톡 자체 인앱 브라우저(KAKAOTALK)는 제외한다 — 거기선 카카오 로그인이 제일 편하다.
function isInAppBrowser() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/KAKAOTALK/i.test(ua)) return false;
  // Barcelona=스레드, FBAV·FB_IAB=페이스북, Instagram, Line, NAVER=네이버앱, "; wv)"=안드로이드 웹뷰 전반
  return /Barcelona|FBAV|FB_IAB|Instagram|Line\/|NAVER\(/i.test(ua) || /; wv\)/.test(ua);
}

// 안드로이드 인앱에서는 로그인 자체를 시스템 크롬으로 넘긴다.
//
// 왜: 2026-09-02 실측 — 스레드 안드로이드 인앱(SM-S936N)에서 카카오 1회·구글 2회가 전부
// 끊긴 사람이 크롬으로 옮기자 구글 로그인이 1초 만에 끝났다(같은 IP, 10:51:03→10:51:35 UTC).
// 인앱 웹뷰엔 카카오·구글 세션이 없고 구글은 웹뷰를 정책 차단(disallowed_useragent)해서
// 어느 버튼이든 인앱 안에서 시작하면 절반 넘게 끊긴다(스레드 인앱 누적: 카카오 3→1, 구글 9→1).
// 메타 계열 인앱(스레드·인스타)은 intent:// 링크를 시스템 브라우저로 넘겨주므로 이를 쓴다.
// iOS 인앱은 프로그램으로 빠져나갈 방법이 없어 기존 안내문(⋯ → 외부 브라우저로 열기)에 맡긴다.
function isAndroidInApp() {
  return isInAppBrowser() && /Android/i.test(navigator.userAgent || "");
}

// intent://host/path?query#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=…;end
// 크롬이 없으면 fallback_url이 같은 웹뷰에서 열려 예전 인앱 흐름(?login= 자동 시작)으로 이어진다.
function chromeIntentUrl(httpsUrl) {
  const u = new URL(httpsUrl);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(httpsUrl)};end`;
}

// 모달을 연 이유별 문구. 체험 CTA를 눌렀는데 "로그인"만 뜨면 랜딩에서 한 약속이 끊긴다.
// 로그인 요구 자체는 그대로 두고, 왜 로그인하는지와 무엇을 받는지를 그 자리에서 알려준다.
const LOGIN_COPY = {
  trial: {
    title: "3일 무료 체험 시작",
    desc: "로그인만 하면 바로 시작됩니다 · 카드 등록 없음",
    footnote: `계정당 1회 · 하루 채널 분석 ${TRIAL_DAILY_ANALYSES}회`,
  },
  purchase: {
    title: "로그인하고 결제 계속하기",
    desc: "결제하면 이 계정에 이용권이 바로 붙습니다",
    footnote: null,
  },
  login: {
    title: "로그인",
    desc: "SNS 계정으로 간편하게 시작하세요",
    footnote: null,
  },
};

function SocialLoginPanel({ user, lastProvider, providers, reason, onLogin, onLogout, variant = "app", handoff = "", onReopenHandoff, onCancelHandoff }) {
  // providers가 아직 안 왔으면 기존대로 전부 보여준다(첫 렌더에서 버튼이 깜빡이지 않게).
  const enabled = Array.isArray(providers) && providers.length ? providers : ["google", "kakao", "naver"];
  const isLarge = variant === "landing" || variant === "modal";
  const copy = LOGIN_COPY[reason] || LOGIN_COPY.login;
  // 앱 내 브라우저에서는 카카오를 권한다. 신서버 nginx 실측(2026-08-23)에서 OAuth 완주율이
  // 카카오 86%(시작 29→콜백 25) vs 구글 46%(13→6)로 반대였고, 구글은 웹뷰를 정책 차단
  // (disallowed_useragent)하기도 한다 — 스레드 인앱에서 구글 5연타 후 이탈한 실사례가 계기.
  // 버튼을 숨기지는 않는다 — 구글로 이미 가입한 사람이 못 들어오면 안 된다.
  const inApp = useMemo(() => isInAppBrowser(), []);
  const androidInApp = useMemo(() => isAndroidInApp(), []);

  return (
    <section className={`rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] ${isLarge ? "p-7" : "p-5"}`}>
      {user ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex size-12 items-center justify-center overflow-hidden rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)]">
            {user.avatar ? (
              <img className="size-full object-cover" src={user.avatar} alt="" />
            ) : (
              <span className="text-sm font-semibold text-[var(--vp-text)]">{String(user.name || "U").slice(0, 1)}</span>
            )}
          </div>
          <div>
            <div className="text-lg font-semibold text-[var(--vp-text)]">{user.name}</div>
            <div className="mt-1 text-sm text-[var(--vp-muted-text)]">{user.provider} 계정으로 로그인됨</div>
          </div>
          <button className="h-11 w-full rounded-md border border-[var(--vp-border)] text-sm font-semibold text-[var(--vp-text)] hover:bg-[var(--vp-hover)]" onClick={onLogout}>
            로그아웃
          </button>
        </div>
      ) : handoff ? (
        // 안드로이드 인앱에서 로그인을 크롬으로 넘긴 뒤. 이 화면(웹뷰)에는 로그인이 붙지 않으니
        // 버튼을 다시 보여주면 같은 시도를 반복하게 된다 — 어디서 계속해야 하는지만 말한다.
        <div className="space-y-4 text-center">
          <h2 className="text-xl font-semibold text-[var(--vp-text)]">Chrome에서 로그인을 진행 중이에요</h2>
          <p className="text-sm text-[var(--vp-muted-text)]">
            로그인이 끝나면 <b className="text-[var(--vp-text)]">Chrome 창에서</b> 그대로 이용해주세요.
            <br />
            이 화면(앱 안 브라우저)으로 돌아오면 로그인 전 상태로 보입니다.
          </p>
          <button
            type="button"
            className="h-11 w-full rounded-md bg-[var(--vp-accent)] text-sm font-semibold text-[var(--vp-on-accent)]"
            onClick={onReopenHandoff}
          >
            Chrome 창 다시 열기
          </button>
          <button
            type="button"
            className="h-10 w-full rounded-md border border-[var(--vp-border)] text-sm text-[var(--vp-muted-text)] hover:bg-[var(--vp-hover)]"
            onClick={onCancelHandoff}
          >
            다른 방법으로 로그인
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-[var(--vp-text)]">{copy.title}</h2>
            <p className="mt-2 text-sm text-[var(--vp-muted-text)]">{copy.desc}</p>
          </div>

          <div className="space-y-3 pt-2">
            {enabled.includes("kakao") && inApp && (
            <button
              className="flex h-12 w-full items-center justify-between rounded-md border border-[#f2d200] bg-[#fee500] px-4 text-sm font-semibold text-black hover:bg-[#f7db00]"
              onClick={() => onLogin("kakao")}
            >
              <span className="flex items-center gap-3">
                <span className="grid size-5 place-items-center rounded-full bg-black text-[10px] font-bold text-[#fee500]">K</span>
                Kakao로 계속하기
              </span>
              {lastProvider === "kakao" ? (
                <span className="rounded-md bg-black/80 px-2 py-1 text-[11px] font-bold text-[#fee500]">최근 사용</span>
              ) : (
                <span className="rounded-md bg-black/80 px-2 py-1 text-[11px] font-bold text-[#fee500]">추천</span>
              )}
            </button>
            )}

            {enabled.includes("google") && (
            <button
              className="flex h-12 w-full items-center justify-between rounded-md border border-[var(--vp-border)] bg-white px-4 text-sm font-semibold text-zinc-950 hover:bg-zinc-50"
              onClick={() => onLogin("google")}
            >
              <span className="flex items-center gap-3">
                <span className="grid size-5 place-items-center text-base font-bold text-[#4285f4]">G</span>
                Google로 계속하기
              </span>
              {lastProvider === "google" && (
                <span className="rounded-md bg-[var(--vp-accent)] px-2 py-1 text-[11px] font-bold text-[var(--vp-on-accent)]">최근 사용</span>
              )}
            </button>
            )}
            {enabled.includes("google") && inApp && !androidInApp && lastProvider !== "google" && (
              <p className="-mt-1 px-1 text-[11px] text-[var(--vp-muted-text)]">
                앱 안에서 열린 화면에서는 구글 로그인이 진행되지 않을 수 있어요. 카카오를 쓰거나, 오른쪽 위 ⋯에서 &lsquo;외부 브라우저로 열기&rsquo; 후 시도해주세요.
              </p>
            )}
            {androidInApp && (
              <p className="-mt-1 px-1 text-[11px] text-[var(--vp-muted-text)]">
                앱 안 브라우저에서는 로그인이 자주 막혀서, 버튼을 누르면 Chrome에서 이어집니다.
              </p>
            )}

            {enabled.includes("kakao") && !inApp && (
            <button
              className="flex h-12 w-full items-center justify-between rounded-md border border-[#f2d200] bg-[#fee500] px-4 text-sm font-semibold text-black hover:bg-[#f7db00]"
              onClick={() => onLogin("kakao")}
            >
              <span className="flex items-center gap-3">
                <span className="grid size-5 place-items-center rounded-full bg-black text-[10px] font-bold text-[#fee500]">K</span>
                Kakao로 계속하기
              </span>
              {lastProvider === "kakao" && (
                <span className="rounded-md bg-black/80 px-2 py-1 text-[11px] font-bold text-[#fee500]">최근 사용</span>
              )}
            </button>
            )}

            {enabled.includes("naver") && (
            <button
              className="flex h-12 w-full items-center justify-between rounded-md border border-[#03c75a] bg-[#03c75a] px-4 text-sm font-semibold text-white hover:bg-[#02b351]"
              onClick={() => onLogin("naver")}
            >
              <span className="flex items-center gap-3">
                <span className="text-sm font-black">N</span>
                Naver로 계속하기
              </span>
              {lastProvider === "naver" && (
                <span className="rounded-md bg-white px-2 py-1 text-[11px] font-bold text-[#03c75a]">최근 사용</span>
              )}
            </button>
            )}
          </div>

          {copy.footnote && (
            <p className="rounded-md bg-[var(--vp-soft)] px-3 py-2 text-center text-xs font-semibold text-[var(--vp-text)]">
              {copy.footnote}
            </p>
          )}

          <p className="pt-1 text-center text-xs text-[var(--vp-muted-text)]">
            로그인 시 이용약관과 개인정보처리방침에 동의한 것으로 간주됩니다.
            <br />본 서비스는 만 14세 이상만 이용할 수 있습니다.
          </p>
        </div>
      )}
    </section>
  );
}

function PayplePaymentButton({ planKey = "1m", label = "시작하기", className = "" }) {
  const [paymentState, setPaymentState] = useState("idle");
  const [paymentMessage, setPaymentMessage] = useState("");
  const plan = PAYPLE_PLANS[planKey] || PAYPLE_PLANS["starter-1m"];

  async function startPayment() {
    setPaymentState("loading");
    setPaymentMessage("");

    try {
      const orderResponse = await fetch("/api/payple/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id }),
      });
      const order = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(order.error || "주문을 만들지 못했습니다.");

      await loadPaypleSdk();
      setPaymentState("waiting");

      window.PaypleCpayAuthCheck({
        clientKey: order.clientKey,
        PCD_PAY_TYPE: "card",
        PCD_PAY_WORK: "CERT",
        PCD_CARD_VER: "02",
        PCD_PAY_GOODS: order.goodsName,
        PCD_PAY_TOTAL: order.amount,
        PCD_PAY_OID: order.orderId,
        PCD_RST_URL: "/payple-result",
        callbackFunction: async (params) => {
          try {
            setPaymentState("confirming");
            const confirmResponse = await fetch("/api/payple/confirm-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: order.orderId,
                orderToken: order.orderToken,
                planId: order.planId,
                paymentResult: params,
              }),
            });
            const confirmResult = await confirmResponse.json();
            if (!confirmResponse.ok) throw new Error(confirmResult.error || "결제 검증에 실패했습니다.");
            // 라이선스가 자동 발급된다. 바로 등록까지 해서 사용자가 코드를 옮겨 적을 필요를 없앤다.
            if (confirmResult.licenseCode) {
              await fetch("/api/access-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ accessCode: confirmResult.licenseCode }),
              }).catch(() => {});
              setPaymentMessage(`결제 완료! 액세스 코드 ${confirmResult.licenseCode}가 자동 등록되었습니다. 잠시 후 새로고침하면 바로 사용할 수 있어요.`);
            } else {
              setPaymentMessage("결제가 완료되었습니다.");
            }
            setPaymentState("done");
          } catch (error) {
            setPaymentState("idle");
            setPaymentMessage(error.message);
          }
        },
      });
    } catch (error) {
      setPaymentState("idle");
      setPaymentMessage(error.message);
    }
  }

  const isBusy = ["loading", "waiting", "confirming"].includes(paymentState);
  const buttonLabel = paymentState === "confirming"
    ? "결제 확인 중"
    : paymentState === "waiting"
      ? "결제창 진행 중"
      : paymentState === "loading"
        ? "주문 생성 중"
        : label;

  return (
    <div>
      <button
        className={`flex w-full items-center justify-center gap-2 rounded-md bg-[var(--vp-accent)] px-4 py-2 text-sm font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
        type="button"
        onClick={startPayment}
        disabled={isBusy}
      >
        {isBusy && <Loader2 className="size-4 animate-spin" />}
        {buttonLabel}
      </button>
      {paymentMessage && (
        <p className={`mt-3 text-xs leading-5 ${paymentState === "done" ? "text-[var(--vp-accent)]" : "text-[var(--vp-negative)]"}`}>
          {paymentMessage}
        </p>
      )}
    </div>
  );
}

function BrandMark({ onClick }) {
  return (
    <button
      type="button"
      className="flex items-center gap-2 rounded-md px-1 py-1 text-left hover:bg-[var(--vp-hover)]"
      onClick={onClick}
      aria-label="CLIPSCOPE 홈"
    >
      {/* 재생버튼 심볼 제거(2026-08-14) — 흑백 브랜드에선 Geist 워드마크 단독이 더 깔끔하다 */}
      <span className="text-lg font-extrabold tracking-[-0.045em] text-[var(--vp-text)]">CLIPSCOPE</span>
    </button>
  );
}

function fmtSnapTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" })} ${String(date.getHours()).padStart(2, "0")}시`;
}

function SparklineTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-2.5 py-1.5 text-xs shadow-lg">
      <div className="text-[var(--vp-muted-text)]">{point.label}</div>
      <div className="font-bold text-[var(--vp-text)]">조회 {fmtNumber(point.viewCount)}회</div>
    </div>
  );
}

// 수집 스냅샷(video_stats)을 그대로 그리는 실측 성장 곡선 — 추가 API 호출 0회.
function ViewGrowthSparkline({ history, gradientId, height = 96 }) {
  const points = (history || [])
    .filter((point) => Number.isFinite(Number(point.viewCount)))
    .map((point) => ({ ...point, label: fmtSnapTime(point.collectedAt) }));
  if (points.length < 2) {
    return (
      <p className="py-4 text-center text-xs text-[var(--vp-muted-text)]">
        수집 스냅샷 {points.length}개 — 다음 수집(12시간 주기)부터 성장 곡선이 그려집니다.
      </p>
    );
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={points} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--vp-accent)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--vp-accent)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{ fill: "var(--vp-muted-text)", fontSize: 12 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
        <YAxis hide domain={["auto", "auto"]} />
        <Tooltip content={<SparklineTooltip />} cursor={{ stroke: "var(--vp-border)" }} />
        <Area
          type="monotone"
          dataKey="viewCount"
          stroke="var(--vp-accent)"
          strokeWidth={2}
          fill="transparent"
          dot={{ r: 2, fill: "var(--vp-accent)", strokeWidth: 0 }}
          activeDot={{ r: 4, fill: "#FF3D00", stroke: "#fff", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function TrackedVideosSection({ trackedVideos, trackedSyncTick, onTrackVideo, onAnalyze, onOpenTop }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!trackedVideos.length) {
      setItems([]);
      return;
    }
    let cancelled = false;
    fetch("/api/tracked-videos")
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled && payload) setItems(payload.tracked || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [trackedSyncTick, trackedVideos.length]);

  if (!trackedVideos.length) {
    // 숨기는 대신 기능을 소개하는 빈 상태 — 추적 0개 사용자에게 존재 자체를 알린다.
    return (
      <section data-tour="tour-tracked" data-usage="tracked" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--vp-border)] bg-[var(--vp-panel)] px-5 py-4">
        <div className="flex items-start gap-2.5 text-sm text-[var(--vp-muted-text)]">
          <Bookmark className="mt-0.5 size-4 shrink-0 text-[var(--vp-accent)]" />
          <span>
            <b className="text-[var(--vp-text)]">영상 추적</b> — 궁금한 영상을 찍어두면 12시간마다 조회수를 기록해
            반짝 바이럴인지 꾸준한 성장인지 곡선으로 보여드립니다. 아직 추적 중인 영상이 없어요.
          </span>
        </div>
        <button
          className="rounded-md border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--vp-accent)] transition hover:brightness-110"
          onClick={onOpenTop}
        >
          Shorts 300에서 골라보기
        </button>
      </section>
    );
  }

  return (
    <section data-tour="tour-tracked" data-usage="tracked" className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
          <BookmarkCheck className="size-4 text-[var(--vp-accent)]" />
          추적 중인 영상
          <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">{trackedVideos.length}/30</span>
        </h2>
        <span className="text-xs text-[var(--vp-muted-text)]">12시간마다 자동 스냅샷 — 순위에서 사라져도 성장 곡선이 계속 쌓입니다</span>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((video) => (
          <div key={video.videoId} className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] p-4">
            <div className="flex gap-3">
              <a href={video.url} target="_blank" rel="noreferrer" className="relative block shrink-0 overflow-hidden rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)]">
                {video.thumbnail ? <img className="aspect-video w-24 object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" /> : <div className="aspect-video w-24" />}
                {video.durationStr && <span className="absolute bottom-1 right-1 rounded-md bg-black/80 px-1 py-px text-[10px] text-white">{video.durationStr}</span>}
              </a>
              <div className="min-w-0 flex-1">
                <a className="line-clamp-2 text-sm font-bold text-[var(--vp-text)] hover:text-[var(--vp-accent)]" href={video.url} target="_blank" rel="noreferrer">
                  {video.title || video.videoId}
                </a>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--vp-muted-text)]">
                  {video.channelTitle && (
                    <button className="hover:text-[var(--vp-accent)]" onClick={() => onAnalyze(video.channelTitle)}>
                      {video.channelTitle}
                    </button>
                  )}
                  <span className="font-bold text-[var(--vp-accent)]">조회 {fmtCompact(video.viewCount)}</span>
                  {video.momentum?.viewsPerHour > 0 && (
                    <span className="flex items-center gap-0.5 font-semibold text-[var(--vp-accent)]">
                      <TrendingUp className="size-3" />
                      +{fmtCompact(video.momentum.viewsPerHour)}/시간
                    </span>
                  )}
                  {video.momentum?.accelerating && (
                    <span className="flex items-center gap-0.5 font-bold text-[var(--vp-accent)]">
                      <Zap className="size-3" />
                      가속 중
                    </span>
                  )}
                </div>
              </div>
              <button
                className="self-start rounded-md p-1 text-[var(--vp-accent)] transition hover:bg-[var(--vp-hover)]"
                title="추적 해제"
                onClick={() => onTrackVideo(video)}
              >
                <BookmarkCheck className="size-4" />
              </button>
            </div>
            <div className="mt-3">
              <ViewGrowthSparkline history={video.history} gradientId={`trackSpark-${video.videoId}`} />
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="p-2 text-sm text-[var(--vp-muted-text)] md:col-span-2 xl:col-span-3">
            추적 목록을 불러오는 중입니다…
          </div>
        )}
      </div>
    </section>
  );
}

// 브리핑 한 칸이 비었을 때 이유를 구분해 보여준다. 실패를 "데이터 없음"으로 적으면
// 사용자는 서비스에 데이터가 없다고 오해하고, 재시도할 방법도 없다.
function BriefPanelFallback({ state, emptyText, onRetry }) {
  if (state === "loading") {
    return (
      <p role="status" className="mt-2 flex items-center gap-1.5 text-xs text-[var(--vp-muted-text)]">
        <Loader2 className="size-3 animate-spin" />
        불러오는 중…
      </p>
    );
  }
  if (state === "error") {
    return (
      <p className="mt-2 text-xs text-[var(--vp-muted-text)]">
        불러오지 못했습니다.
        <button className="ml-1.5 font-bold text-[var(--vp-accent)] hover:underline" onClick={onRetry}>
          다시 시도
        </button>
      </p>
    );
  }
  return <p className="mt-2 text-xs text-[var(--vp-muted-text)]">{emptyText}</p>;
}

function Dashboard({ data, topVideos, onAnalyze, onOpenTop, trackedVideos, trackedSyncTick, onTrackVideo, accessPlan, collectedAt = "", niche = "", onChangeNiche }) {
  const topVideo = topVideos[0];
  // 내 니치: 보드에서 제목 키워드로 걸러 3개 이상이면 그 범위로, 아니면 전체로 (2026-10-10 개인화)
  const nicheDef = TOP_TAG_FILTERS.find((item) => item.key === niche && item.key !== "all") || null;
  // 백엔드 온도계와 같은 규칙: 드라마는 시니어 사연극을 뺀다(제목 키워드만 보면 "#시니어드라마"가 드라마로 잡힌다)
  const inNiche = useCallback(
    (video) => matchesTagKeywords(video, niche) && !(niche === "drama" && matchesTagKeywords(video, "senior")),
    [niche],
  );
  const nicheVideos = useMemo(() => (nicheDef ? topVideos.filter(inNiche) : []), [topVideos, nicheDef, inNiche]);
  const nicheScoped = Boolean(nicheDef) && nicheVideos.length >= 3;
  // 어제의 신호, 오늘의 결과 — 2일차 복귀 장치. 어제 수집분 대비 하루 사이 가장 많이 큰 영상
  const [recap, setRecap] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/yesterday-recap?region=KR")
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled && payload) setRecap(payload);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const recapItems = useMemo(() => {
    const items = recap?.items || [];
    if (!nicheDef) return items.slice(0, 3);
    const mine = items.filter(inNiche);
    const rest = items.filter((item) => !inNiche(item));
    return [...mine, ...rest].slice(0, 3);
  }, [recap, nicheDef, inNiche]);
  // 1면 헤드라인 — 신문 1면처럼 오늘 바뀌는 숫자 하나. 보드 실측에서 바로 계산(추가 API 없음).
  // 가속 중 영상이 있으면 그 개수, 없으면 가장 빨리 붙는 영상의 시간당 증가. 둘 다 없으면 안 그린다 (2026-10-10 독창성 1번)
  const frontPage = useMemo(() => {
    const pool = nicheScoped ? nicheVideos : topVideos;
    const scope = nicheScoped ? `${nicheDef.label} 보드` : "보드";
    if (!pool.length) return null;
    const withMomentum = pool.filter((video) => video.momentum?.viewsPerHour > 0);
    const fastest = [...withMomentum].sort((a, b) => (b.momentum?.viewsPerHour || 0) - (a.momentum?.viewsPerHour || 0))[0];
    const accelerating = pool.filter((video) => video.momentum?.accelerating).length;
    if (accelerating > 0) {
      return {
        number: String(accelerating),
        unit: "개",
        headline: `${scope} ${fmtNumber(pool.length)}개 중 ${accelerating}개가 지금 가속 중`,
        sub: fastest ? `가장 빠른 영상은 시간당 +${fmtCompact(fastest.momentum.viewsPerHour)}회 · ${fastest.title}` : "",
      };
    }
    if (fastest) {
      return {
        number: `+${fmtCompact(fastest.momentum.viewsPerHour)}`,
        unit: "/시간",
        headline: nicheScoped ? `${nicheDef.label}에서 지금 가장 빨리 붙는 영상` : "지금 가장 빨리 붙는 영상의 시간당 조회수",
        sub: fastest.title,
      };
    }
    return null;
  }, [topVideos, nicheVideos, nicheScoped, nicheDef]);
  const [rising, setRising] = useState([]);
  const [snapshotDays, setSnapshotDays] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [briefTrends, setBriefTrends] = useState([]);
  const [briefTopics, setBriefTopics] = useState([]);
  const [channelEvents, setChannelEvents] = useState([]);
  const [risingRegion, setRisingRegion] = useState("KR");

  // 재조회 트리거. 레이더와 브리핑이 같이 쓰므로 두 effect보다 위에 선언한다 —
  // 아래에 두면 effect의 의존성 배열이 렌더 중에 TDZ를 건드려 앱 전체가 죽는다.
  const [briefReloadTick, setBriefReloadTick] = useState(0);

  // 브리핑과 같은 처리 — 이용권이 붙기 전에 마운트되면 403이 나는데 재조회가 없어
  // "아직 상승 채널이 감지되지 않았습니다"가 뜬 채로 굳었다(2026-08-04 확인).
  // 7/30에 브리핑만 고치고 이 effect를 빠뜨렸다.
  const [risingState, setRisingState] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    setRisingState("loading");
    fetchJsonRetry(`/api/rising-channels?region=${risingRegion}`, { signal: controller.signal })
      .then((payload) => {
        if (!payload) return;
        setRising(payload.rising || []);
        setSnapshotDays(payload.snapshotDays ?? null);
        setRisingState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setRisingState("error");
      });
    return () => controller.abort();
  }, [risingRegion, accessPlan, briefReloadTick]);

  // 브리핑 3칸은 실패해도 "데이터 없음"과 구분이 안 돼서, 로딩/실패를 따로 들고 간다.
  // accessPlan을 의존성에 두는 이유: 이용권이 붙기 전에 마운트되면 403이 나는데,
  // 예전에는 재조회가 없어 "진입할 니치"가 빈 채로 굳었다(가장 느린 요청이라 특히 잘 걸림).
  const [briefTrendsState, setBriefTrendsState] = useState("loading");
  const [briefTopicsState, setBriefTopicsState] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setBriefTrendsState("loading");
    setBriefTopicsState("loading");

    fetchJsonRetry("/api/weekly-report", { signal })
      .then((payload) => {
        if (payload) setWeekly(payload);
      })
      .catch(() => {});
    fetchJsonRetry("/api/tag-trends?region=KR", { signal })
      .then((payload) => {
        if (!payload) return;
        setBriefTrends(payload.trends || []);
        setBriefTrendsState("ready");
      })
      .catch(() => {
        if (!signal.aborted) setBriefTrendsState("error");
      });
    fetchJsonRetry("/api/trending-topics?region=KR", { signal })
      .then((payload) => {
        if (!payload) return;
        setBriefTopics(payload.topics || []);
        setBriefTopicsState("ready");
      })
      .catch(() => {
        if (!signal.aborted) setBriefTopicsState("error");
      });
    fetchJsonRetry("/api/channel-events", { signal })
      .then((payload) => {
        if (payload) setChannelEvents(payload.events || []);
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [accessPlan, briefReloadTick]);

  // 오늘의 신호: 서버의 급상승 1위(매일 갱신) > 내 최근 분석 최고점 > Top300 1위 순으로 선택
  const topRising = rising[0];

  // 오늘의 브리핑 재료 — 전부 이미 받아둔 데이터의 조합이라 추가 API 비용 없음
  const acceleratingVideos = useMemo(() => {
    const withMomentum = topVideos.filter((video) => video.momentum?.viewsPerHour > 0);
    const accelerating = withMomentum.filter((video) => video.momentum?.accelerating);
    const pool = accelerating.length ? accelerating : withMomentum;
    const sorted = [...pool].sort((a, b) => (b.momentum?.recentViewsPerHour || b.momentum?.viewsPerHour || 0) - (a.momentum?.recentViewsPerHour || a.momentum?.viewsPerHour || 0));
    if (!nicheDef) return sorted.slice(0, 3);
    // 내 니치 영상을 앞으로 — 같은 집계, 순서만 내 기준 (2026-10-10 개인화)
    const mine = sorted.filter(inNiche);
    const rest = sorted.filter((video) => !inNiche(video));
    return [...mine, ...rest].slice(0, 3);
  }, [topVideos, nicheDef, inNiche]);
  const myTrend = useMemo(() => (nicheDef ? briefTrends.find((trend) => trend.key === niche) || null : null), [briefTrends, nicheDef, niche]);
  const blueNiches = useMemo(
    () => briefTrends.filter((trend) => trend.ocean === "blue" && trend.key !== niche).slice(0, myTrend ? 2 : 3),
    [briefTrends, niche, myTrend],
  );
  const briefTopTopics = briefTopics.slice(0, 3);
  const briefPending = briefTrendsState !== "ready" || briefTopicsState !== "ready";
  // 로딩·실패 중에도 섹션은 띄운다 — 안 그러면 실패가 "브리핑 자체가 없음"으로 보인다.
  const hasBriefing = acceleratingVideos.length > 0 || blueNiches.length > 0 || Boolean(myTrend) || briefTopTopics.length > 0 || briefPending;
  const briefingDate = new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });

  return (
    // 벤토 배치 — 정보 밀도가 다른 패널을 6열 그리드에 서로 다른 크기로 앉힌다.
    // 행 높이는 auto: 실데이터라 목록 길이가 제각각이고, 고정 높이를 주면 잘리거나 억지로 늘어난다.
    <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
      {frontPage && (
        <section data-usage="front-page" className="border-y-[3px] border-black py-5 md:col-span-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="brut-num text-[14px] tracking-[0.08em] text-[#FF3D00]">오늘의 1면</span>
            {collectedAt && <span className="brut-num text-[14px] tracking-[0.08em] text-[#FF3D00]">{fmtKstDateline(collectedAt)} 수집분</span>}
            {onChangeNiche && (
              <button type="button" className="ml-auto text-xs font-semibold underline underline-offset-4 hover:text-[#FF3D00]" onClick={onChangeNiche}>
                {nicheDef ? `내 니치 · ${nicheDef.label}` : "내 니치 정하기"}
              </button>
            )}
          </div>
          <button type="button" className="mt-3 flex w-full flex-wrap items-end gap-x-5 gap-y-2 text-left" onClick={onOpenTop} title="Shorts 300 열기">
            <div className="brut-num text-[clamp(3.5rem,8vw,6rem)] leading-none text-[#FF3D00]">
              {frontPage.number}
              <span className="ml-1 text-[0.4em]">{frontPage.unit}</span>
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="brut-display text-[clamp(1.5rem,3vw,2rem)] leading-tight text-[var(--vp-text)]">{frontPage.headline}</div>
              {frontPage.sub && <div className="mt-1 line-clamp-1 text-[15px] text-[var(--vp-muted-text)]">{frontPage.sub}</div>}
            </div>
          </button>
        </section>
      )}
      <MorningBriefToggle variant="inline" className="md:col-span-6" />
      {recapItems.length > 0 && (
        <section data-usage="recap" className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] md:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
              <TrendingUp className="size-4" />
              어제의 신호, 오늘의 결과
            </h2>
            <span className="text-xs text-[var(--vp-muted-text)]">
              {recap?.thenAt ? `${fmtKstDateline(recap.thenAt)} 수집분 대비` : "어제 수집분 대비"}
              {recap?.comparedCount ? ` · ${fmtNumber(recap.comparedCount)}개 비교 · 두 배 넘게 큰 영상 ${recap.grew2xCount}개` : ""}
            </span>
          </div>
          <div className="grid gap-px bg-[var(--vp-border)] md:grid-cols-3">
            {recapItems.map((item) => (
              <a key={item.videoId} href={item.url} target="_blank" rel="noreferrer" className="flex gap-3 bg-[var(--vp-panel)] p-4 hover:bg-[var(--vp-hover)]">
                <img className="aspect-video w-24 shrink-0 border border-black object-cover" src={item.thumbnail} alt="" loading="lazy" />
                <div className="min-w-0">
                  <div className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--vp-text)]">{item.title}</div>
                  <div className="mt-1 text-xs text-[var(--vp-muted-text)]">{item.channelTitle}</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="brut-num text-2xl leading-none text-[#FF3D00]">+{fmtCompact(item.deltaViews)}</span>
                    <span className="text-xs text-[var(--vp-muted-text)]">{fmtCompact(item.viewsThen)} → {fmtCompact(item.viewsNow)}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
      {hasBriefing && (
        <section data-tour="tour-briefing" data-usage="briefing" className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] md:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
              <Zap className="size-4 text-[var(--vp-accent)]" />
              오늘의 브리핑
              <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">{briefingDate}</span>
            </h2>
            <span className="text-xs text-[var(--vp-muted-text)]">오늘 뭐 올리지 — 수집 데이터 기반 3줄 요약</span>
          </div>
          <div className="grid gap-px bg-[var(--vp-border)] md:grid-cols-3">
            <div className="bg-[var(--vp-panel)] p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--vp-muted-text)]">지금 올라탈 영상</div>
              {acceleratingVideos.length ? (
                <ul className="mt-2 space-y-2">
                  {acceleratingVideos.map((video) => (
                    <li key={video.videoId} className="text-sm">
                      <button className="block max-w-full truncate text-left font-semibold text-[var(--vp-text)] hover:text-[var(--vp-accent)]" onClick={onOpenTop} title={video.title}>
                        {video.title}
                      </button>
                      <span className="text-xs text-[var(--vp-accent)]">
                        +{fmtCompact(video.momentum?.recentViewsPerHour || video.momentum?.viewsPerHour)}/시간
                        {video.momentum?.accelerating && " · 가속 중"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[var(--vp-muted-text)]">스냅샷이 쌓이면 실측 상승 영상이 표시됩니다.</p>
              )}
            </div>
            <div className="bg-[var(--vp-panel)] p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--vp-muted-text)]">진입할 니치</div>
              {blueNiches.length || myTrend ? (
                <ul className="mt-2 space-y-2">
                  {myTrend && (
                    <li className="text-sm">
                      <span className="font-semibold text-[var(--vp-text)]">{myTrend.label}</span>
                      <span className="ml-1.5 border border-black px-1 py-px text-[10px] font-bold">내 니치</span>
                      <span className={`ml-1.5 rounded-md px-1 py-px text-[10px] font-bold ${OCEAN_LABELS[myTrend.ocean]?.cls || ""}`}>{OCEAN_LABELS[myTrend.ocean]?.label || myTrend.ocean}</span>
                      <div className="text-xs text-[var(--vp-muted-text)]">평균 {fmtCompact(myTrend.avgThisWeek)}회 · 경쟁 {myTrend.countThisWeek}개</div>
                    </li>
                  )}
                  {blueNiches.map((trend) => (
                    <li key={trend.key} className="text-sm">
                      <span className="font-semibold text-[var(--vp-text)]">{trend.label}</span>
                      <span className="ml-1.5 rounded-md bg-[var(--vp-info-soft)] px-1 py-px text-[10px] font-bold text-[var(--vp-info)]">블루오션</span>
                      <div className="text-xs text-[var(--vp-muted-text)]">평균 {fmtCompact(trend.avgThisWeek)}회 · 경쟁 {trend.countThisWeek}개</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <BriefPanelFallback
                  state={briefTrendsState}
                  emptyText="이번 주 블루오션 판정 니치가 아직 없습니다."
                  onRetry={() => setBriefReloadTick((tick) => tick + 1)}
                />
              )}
            </div>
            <div className="bg-[var(--vp-panel)] p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[var(--vp-muted-text)]">먹히는 소재</div>
              {briefTopTopics.length ? (
                <ul className="mt-2 space-y-2">
                  {briefTopTopics.map((topic) => (
                    <li key={topic.word} className="text-sm">
                      <span className="font-semibold text-[var(--vp-text)]">{topic.word}</span>
                      <div className="text-xs text-[var(--vp-muted-text)]">최고 {fmtCompact(topic.maxViews)}회 · 채널 {topic.channelCount}곳에서 검증</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <BriefPanelFallback
                  state={briefTopicsState}
                  emptyText="수집 데이터가 쌓이면 소재가 표시됩니다."
                  onRetry={() => setBriefReloadTick((tick) => tick + 1)}
                />
              )}
            </div>
          </div>
        </section>
      )}

      {channelEvents.length > 0 && (
        <section data-usage="favorites-signal" className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] md:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
              <BellRing className="size-4 text-[var(--vp-accent)]" />
              즐겨찾기 신호
            </h2>
            <span className="text-xs text-[var(--vp-muted-text)]">즐겨찾기 채널의 일일 스냅샷에서 평소보다 큰 움직임만 골라냅니다</span>
          </div>
          <div>
            {channelEvents.map((event, index) => (
              <div key={`${event.channelId}-${event.type}-${index}`} className="flex flex-wrap items-center gap-2 border-b border-[var(--vp-border)] px-5 py-3 last:border-b-0">
                {event.thumbnail ? (
                  <img className="size-9 shrink-0 rounded-full border border-[var(--vp-border)] object-cover" src={event.thumbnail} alt="" loading="lazy" />
                ) : (
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--vp-soft)] text-[11px] font-bold text-[var(--vp-muted-text)]">
                    {(event.title || "?").slice(0, 1)}
                  </div>
                )}
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                <button
                  className="font-bold text-[var(--vp-text)] hover:text-[var(--vp-accent)]"
                  onClick={() => onAnalyze(event.title, { channelId: event.channelId })}
                >
                  {event.title || event.channelId}
                </button>
                {event.type === "view_spike" && (
                  <span className="text-sm text-[var(--vp-accent)]">
                    평소보다 <b>{event.multiplier}배</b> 빠른 조회수 상승 — 하루 +{fmtCompact(event.dailyViews)}회
                  </span>
                )}
                {event.type === "view_surge" && (
                  <span className="text-sm text-[var(--vp-accent)]">조회수 폭증 — 하루 +{fmtCompact(event.dailyViews)}회</span>
                )}
                {event.type === "sub_surge" && (
                  <span className="text-sm text-[var(--vp-accent)]">구독자 급증 — 하루 +{fmtCompact(event.dailySubs)}명</span>
                )}
                </div>
                <span className="shrink-0 text-xs text-[var(--vp-muted-text)]">{event.date}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 추적 카드는 썸네일+지표+스파크라인이라 반폭에 욱여넣으면 글자가 세로로 쪼개진다 — 전폭 고정 */}
      <div className="md:col-span-6">
        <TrackedVideosSection
          trackedVideos={trackedVideos}
          trackedSyncTick={trackedSyncTick}
          onTrackVideo={onTrackVideo}
          onAnalyze={onAnalyze}
          onOpenTop={onOpenTop}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:col-span-6">
        <Metric title="분석 채널" value={`${fmtNumber(data.analyzed)}개`} icon={Users} tone="teal" />
        <Metric title="평균 조회/구독" value={`${data.avgRatio.toFixed(1)}%`} icon={Activity} tone="cyan" />
        <Metric title="즐겨찾기" value={`${fmtNumber(data.favorites)}개`} icon={Star} tone="amber" />
      </div>

      {/* "오늘 감지된 신호"(급상승 1위 한 채널) 카드는 바로 아래 급상승 레이더 1위와 같은 정보라 삭제 (2026-10-10 화면별 채점) */}

      <section data-tour="tour-rising" data-usage="rising" className={`overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] ${weekly ? "md:col-span-3 md:row-span-2" : "md:col-span-6"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
            <TrendingUp className="size-4 text-[var(--vp-accent)]" />
            급상승 레이더
            <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">최근 3일 조회수 증가</span>
          </h2>
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {LEGACY_REGIONS.map(({ code, label }) => (
                <button
                  key={code}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                    risingRegion === code
                      ? "bg-[var(--vp-accent)] text-[var(--vp-on-accent)]"
                      : "text-[var(--vp-muted-text)] hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]"
                  }`}
                  onClick={() => setRisingRegion(code)}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="hidden text-xs text-[var(--vp-muted-text)] md:inline">CLIPSCOPE가 매일 직접 기록한 스냅샷 비교 · 매일 갱신</span>
          </div>
        </div>
        {rising.length === 0 ? (
          <div aria-live="polite" className="px-5 py-8 text-center text-sm text-[var(--vp-muted-text)]">
            {risingState === "loading" ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin" />
                불러오는 중…
              </span>
            ) : risingState === "error" ? (
              <>
                불러오지 못했습니다.
                <button
                  className="ml-1.5 font-bold text-[var(--vp-accent)] hover:underline"
                  onClick={() => setBriefReloadTick((tick) => tick + 1)}
                >
                  다시 시도
                </button>
              </>
            ) : snapshotDays !== null && snapshotDays < 2 ? (
              "스냅샷을 쌓는 중입니다 — 내일부터 채널별 조회수 증가량이 여기에 표시됩니다."
            ) : (
              "아직 상승 채널이 감지되지 않았습니다."
            )}
          </div>
        ) : (
          rising.map((channel, index) => (
            <div key={channel.channelId} className="flex items-center gap-3 border-b border-[var(--vp-border)] px-5 py-3 transition last:border-b-0 hover:bg-[var(--vp-hover)]">
              <span className={`brut-num w-6 text-center text-lg leading-none ${index < 3 ? "text-[#FF3D00]" : "text-[var(--vp-text)]"}`}>{index + 1}</span>
              {channel.thumbnail ? (
                <img className="size-9 shrink-0 rounded-full border border-[var(--vp-border)] object-cover" src={channel.thumbnail} alt="" />
              ) : (
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--vp-soft)] text-xs font-bold text-[var(--vp-muted-text)]">
                  {(channel.title || "?").slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <button className="block max-w-full truncate font-bold text-[var(--vp-text)] hover:text-[var(--vp-accent)]" onClick={() => onAnalyze(channel.title, { channelId: channel.channelId })}>
                  {channel.title || "이름 수집 중"}
                </button>
                <div className="text-xs text-[var(--vp-muted-text)]">
                  구독 {fmtCompact(channel.subscriberCount)}
                  {channel.category && <> · {channel.category}</>}
                  {channel.deltaSubscribers > 0 && <> · 구독자 +{fmtCompact(channel.deltaSubscribers)}</>}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-[var(--vp-accent)]">+{fmtCompact(channel.deltaViews)}</div>
                <div className="text-[11px] text-[var(--vp-muted-text)]">조회수 {channel.days}일</div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* 래퍼를 무조건 그리면 weekly가 없을 때 빈 div가 격자 칸을 먹어 구멍이 남는다 */}
      {weekly && (
        <div className="md:col-span-3 md:row-span-2 [&>section]:h-full">
          <WeeklyReportSection weekly={weekly} onAnalyze={onAnalyze} />
        </div>
      )}

      {/* "최근 신호 TOP 3"는 채널 발견·Shorts 300 상위와 중복이라 삭제 (2026-10-10 화면별 채점) */}
    </div>
  );
}

function WeeklyReportSection({ weekly, onAnalyze }) {
  if (!weekly) return null;
  const { channels, summary } = weekly;
  if (!channels?.length) {
    return (
      <section data-usage="weekly-report" className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
          <BarChart3 className="size-4 text-[var(--vp-accent)]" />
          주간 성장 리포트
        </h2>
        <p className="mt-3 text-sm text-[var(--vp-muted-text)]">
          채널을 즐겨찾기하면 매일 자동으로 기록되는 성장 스냅샷으로 주간 리포트가 만들어집니다.
        </p>
      </section>
    );
  }
  return (
    <section data-usage="weekly-report" className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
          <BarChart3 className="size-4 text-[var(--vp-accent)]" />
          주간 성장 리포트
          <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">즐겨찾기 채널 · 최근 7일</span>
        </h2>
        {summary && (
          <span className="text-xs text-[var(--vp-muted-text)]">
            합산 조회수 +{fmtCompact(summary.totalDeltaViews)} · 구독자 {summary.totalDeltaSubscribers >= 0 ? "+" : ""}{fmtCompact(summary.totalDeltaSubscribers)}
          </span>
        )}
      </div>
      {summary?.topViewsChannel && (
        <div className="border-b border-l-4 border-black px-5 py-3 text-sm text-[var(--vp-text)]">
          이번 주 MVP: <span className="font-bold text-[var(--vp-accent)]">{summary.topViewsChannel.title}</span>
          {" — 조회수 +"}{fmtCompact(summary.topViewsChannel.deltaViews)}
        </div>
      )}
      {channels.map((channel) => (
        <div key={channel.channelId} className="flex items-center gap-3 border-b border-[var(--vp-border)] px-5 py-3 transition last:border-b-0 hover:bg-[var(--vp-hover)]">
          {channel.thumbnail ? (
            <img className="size-9 shrink-0 rounded-full border border-[var(--vp-border)] object-cover" src={channel.thumbnail} alt="" loading="lazy" />
          ) : (
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--vp-soft)] text-xs font-bold text-[var(--vp-muted-text)]">
              {(channel.title || "?").slice(0, 1)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <button className="block max-w-full truncate font-bold text-[var(--vp-text)] hover:text-[var(--vp-accent)]" onClick={() => onAnalyze(channel.title, { channelId: channel.channelId })}>
              {channel.title || "이름 수집 중"}
            </button>
            {channel.insufficient ? (
              <div className="text-xs text-[var(--vp-muted-text)]">스냅샷 기록 중 ({channel.snapshotDays}일차) — 이틀 이상 쌓이면 집계됩니다</div>
            ) : (
              <div className="text-xs text-[var(--vp-muted-text)]">
                구독 {fmtCompact(channel.subscriberCount)}
                {channel.deltaSubscribers !== 0 && <> ({channel.deltaSubscribers > 0 ? "+" : ""}{fmtCompact(channel.deltaSubscribers)})</>}
                {channel.deltaAvgViews != null && <> · 평균 조회수 {channel.deltaAvgViews >= 0 ? "+" : ""}{fmtCompact(channel.deltaAvgViews)}</>}
              </div>
            )}
          </div>
          {!channel.insufficient && (
            <div className="text-right">
              <div className="font-bold text-[var(--vp-accent)]">+{fmtCompact(channel.deltaViews)}</div>
              <div className="text-[11px] text-[var(--vp-muted-text)]">주간 조회수</div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

function buildAnalysisCsv(analysis) {
  const esc = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const head = ["제목", "게시일", "조회수", "좋아요", "댓글", "쇼츠여부", "길이", "기회점수", "월예상수익(mid)", "URL"];
  const rows = (analysis.videos || []).map((video) => [
    video.title, video.publishedAt, video.viewCount, video.likeCount, video.commentCount,
    video.isShorts ? "쇼츠" : "일반", video.durationStr, video.opportunity?.score ?? "",
    video.estimatedRevenue?.mid ?? "", video.url,
  ]);
  return "﻿" + [head, ...rows].map((row) => row.map(esc).join(",")).join("\n");
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function buildBoardCsv(videos) {
  const header = ["순위", "제목", "채널", "조회수", "좋아요", "시간당 증가", "가속중", "기회점수", "등급", "향후30일 예상수익(원)", "업로드일", "URL"];
  const rows = videos.map((video, index) => [
    index + 1,
    video.title,
    video.channelTitle,
    video.viewCount,
    video.likeCount,
    video.momentum?.viewsPerHour ?? "",
    video.momentum?.accelerating ? "Y" : "",
    video.opportunity?.score ?? "",
    video.opportunity?.grade ?? "",
    video.estimatedRevenue?.mid ?? "",
    (video.publishedAt || "").slice(0, 10),
    video.url,
  ]);
  // BOM을 붙여야 엑셀이 한글을 UTF-8로 읽는다.
  return "\uFEFF" + [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function Explore({ query, setQuery, analysis, loading, favorites, note, onAnalyze, onFavorite, onNote, trackedVideos, onTrackVideo, accessPlan, onRequirePro, recent = [], onAnalyzeChannel }) {
  const channel = analysis?.channel;
  const scores = analysis?.scores;
  const isFavorite = channel && favorites.includes(channel.channelId);
  const [myChannelId, setMyChannelId] = useState(() => readStorage("viewpickMyChannel", ""));
  const [compareList, setCompareList] = useState(() => readStorage("viewpickCompare", []));
  const isMyChannel = channel && myChannelId === channel.channelId;
  const inCompare = channel && compareList.some((item) => item.channelId === channel.channelId);

  function toggleMyChannel() {
    const next = isMyChannel ? "" : channel.channelId;
    setMyChannelId(next);
    writeStorage("viewpickMyChannel", next);
  }

  function toggleCompare() {
    let next;
    if (inCompare) {
      next = compareList.filter((item) => item.channelId !== channel.channelId);
    } else {
      next = [...compareList, { channelId: channel.channelId, title: channel.title }].slice(-3);
    }
    setCompareList(next);
    writeStorage("viewpickCompare", next);
  }

  function exportCsv() {
    if (accessPlan !== "pro") {
      onRequirePro?.();
      return;
    }
    downloadCsv(`clipscope-${channel.title}-${new Date().toISOString().slice(0, 10)}.csv`, buildAnalysisCsv(analysis));
  }

  return (
    <div className="space-y-6">
      <section data-tour="tour-explore-input" data-usage="explore-input" className="rounded-lg border-2 border-black bg-white p-5">
        <div className="mb-4">
          <h2 className="text-xl font-semibold">채널 분석하기</h2>
          <p className="mt-1 text-sm text-[var(--vp-muted-text)]">YouTube 채널 URL, 핸들, 채널명을 입력하면 최근 영상 기반으로 분석합니다.</p>
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <Input
            className="h-12 border-[var(--vp-border)] bg-[var(--vp-panel)] text-[var(--vp-text)] placeholder:text-[var(--vp-muted-text)]"
            value={query}
            placeholder="https://www.youtube.com/@channel 또는 채널명"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onAnalyze();
            }}
          />
          <Button
            className="h-12 rounded-lg bg-[var(--vp-accent)] px-7 font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
            onClick={onAnalyze}
            disabled={loading}
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : "분석하기"}
          </Button>
        </div>
      </section>

      {!analysis && (
        <>
          <EmptyState
            icon={Search}
            title="분석할 채널을 입력하세요"
            description="최근 영상 30개를 기준으로 기회 점수, 상승 지표, 예상 쇼츠 수익을 계산합니다."
          />
          {/* 빈 상태에서 최근 분석으로 가는 길이 없었다 → 바로가기 칩 (2026-10-10 화면별 채점) */}
          {recent.length > 0 && onAnalyzeChannel && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">최근 분석</span>
              {recent.slice(0, 6).map((item) => (
                <button
                  key={item.channelId}
                  type="button"
                  className="border border-black bg-white px-3 py-1.5 hover:bg-black hover:text-white"
                  onClick={() => onAnalyzeChannel(item.title, { channelId: item.channelId })}
                >
                  {item.title}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {analysis && (
        <>
          <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <img className="size-20 shrink-0 rounded-full border border-[var(--vp-border)] object-cover" src={channel.thumbnail} alt="" />
                <div className="min-w-0">
                  <h2 className="truncate text-2xl font-semibold">{channel.title}</h2>
                  <p className="mt-1 line-clamp-2 max-w-3xl text-sm text-[var(--vp-muted-text)]">{channel.description || "채널 설명이 없습니다."}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a className="rounded-lg bg-red-500 px-4 py-2 text-sm font-bold text-white" href={channel.url} target="_blank" rel="noreferrer">
                      YouTube에서 보기
                    </a>
                    <button
                      className="flex items-center gap-2 rounded-lg border border-[var(--vp-border)] px-4 py-2 text-sm font-bold text-[var(--vp-text)] hover:bg-[var(--vp-soft)]"
                      onClick={() => onFavorite(channel)}
                    >
                      {isFavorite ? <BookmarkCheck className="size-4 text-[var(--vp-accent)]" /> : <Bookmark className="size-4" />}
                      {isFavorite ? "저장됨" : "즐겨찾기"}
                    </button>
                    <button
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold hover:bg-[var(--vp-soft)] ${
                        isMyChannel ? "border-[color:var(--vp-accent)] text-[var(--vp-accent)]" : "border-[var(--vp-border)] text-[var(--vp-text)]"
                      }`}
                      onClick={toggleMyChannel}
                      title="내 채널로 설정하면 분석 결과를 '무엇을 고칠지' 진단 관점으로 요약해줍니다"
                    >
                      <Users className="size-4" />
                      {isMyChannel ? "내 채널 ✓" : "내 채널로 설정"}
                    </button>
                    <button
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold hover:bg-[var(--vp-soft)] ${
                        inCompare ? "border-[color:var(--vp-accent)] text-[var(--vp-accent)]" : "border-[var(--vp-border)] text-[var(--vp-text)]"
                      }`}
                      onClick={toggleCompare}
                    >
                      <BarChart3 className="size-4" />
                      {inCompare ? "비교함에 있음" : "비교함에 추가"}
                    </button>
                    <button
                      className="flex items-center gap-2 rounded-lg border border-[var(--vp-border)] px-4 py-2 text-sm font-bold text-[var(--vp-text)] hover:bg-[var(--vp-soft)]"
                      onClick={exportCsv}
                      title="최근 영상 목록을 CSV로 내려받습니다 (Pro)"
                    >
                      CSV
                      {accessPlan !== "pro" && <span className="rounded-md bg-[var(--vp-accent-soft)] px-1 text-[10px] font-bold text-[var(--vp-accent)]">PRO</span>}
                    </button>
                  </div>
                </div>
              </div>
              <div className="rounded-lg border-2 border-black bg-white p-5 text-center">
                <div className={`brut-num text-[3.5rem] leading-none ${gradeTone(scores.gemScore)}`}>{scores.gemScore}</div>
                <div className="mt-2 text-sm font-bold">기회 점수 · {scores.grade}급</div>
              </div>
            </div>
          </section>

          <AnalysisDeltaBanner history={analysis.subscriberHistory} />

          <div className="grid gap-4 md:grid-cols-4">
            <Metric title="구독자" value={fmtCompact(channel.subscriberCount)} icon={Users} tone="teal" />
            <Metric title="총 조회수" value={fmtCompact(channel.viewCount)} icon={Play} tone="cyan" />
            <Metric title="조회/구독 비율" value={`${scores.viewSubRatio}%`} icon={TrendingUp} tone="amber" />
            <Metric
              title="월 예상 쇼츠 수익"
              value={fmtWon(scores.estimatedShortsRevenue)}
              sub={scores.estimatedShortsRevenue > 0 ? `범위 ${midToRange(scores.estimatedShortsRevenue)} · 평균 기준` : null}
              icon={Gem}
              tone="rose"
              hint={`평균 RPM 기준값이며, 실제로는 ${REVENUE_BASIS_NOTE} 이 조회수 페이스라면 벌 수 있는 잠재 수익으로 참고하세요.`}
            />
          </div>

          {isMyChannel && <MyChannelDiagnosis analysis={analysis} />}

          <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
              <h3 className="mb-5 text-lg font-semibold">채널 신호 분석</h3>
              <ScoreBar label="상승 지표" value={scores.riseScore} />
              <ScoreBar label="참여율" value={Math.min((scores.likeRate / 6) * 100, 100)} display={`좋아요 ${scores.likeRate}%`} />
              <ScoreBar label="쇼츠 비중" value={scores.shortsRatio} suffix="%" />
              <ScoreBar label="최근 업로드" value={Math.min(scores.recentVideoCount * 4, 100)} display={`${scores.recentVideoCount}개`} />
              <ScoreBar label="최근 쇼츠 수" value={Math.min(scores.recentShortsCount * 8, 100)} display={`${scores.recentShortsCount}개`} />
            </div>
            <div className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
              <h3 className="mb-3 text-lg font-semibold">내 메모</h3>
              <textarea
                className="min-h-40 w-full resize-none rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-4 text-sm text-[var(--vp-text)] vp-focus-ring outline-none placeholder:text-[var(--vp-muted-text)] focus:border-[var(--vp-accent)]/60"
                placeholder="콘텐츠 흐름, 벤치마킹 포인트, 다음 액션을 적어보세요."
                value={note}
                onChange={(event) => onNote(channel.channelId, event.target.value)}
              />
            </div>
          </section>

          <ReplicationStrategySection data={analysis.replicationStrategy} timing={analysis.uploadTiming} channelTitle={channel.title} channelId={channel.channelId} />


          <MonthlyRevenueSection data={analysis.monthlyRevenue} />

          <HitVideosSection data={analysis.hitVideos} />

          <UploadTimingSection data={analysis.uploadTiming} />

          <ViewTrendChart videos={analysis.videos} />

          <SubscriberTrendChart history={analysis.subscriberHistory} />

          <CommentInsightsSection data={analysis.commentInsights} />

          <RecentVideos videos={analysis.videos} trackedVideos={trackedVideos} onTrackVideo={onTrackVideo} />
        </>
      )}

      <CompareSection compareList={compareList} setCompareList={setCompareList} onAnalyze={onAnalyze} />
    </div>
  );
}

// 내 채널 진단: 같은 분석 데이터를 "무엇을 고칠지" 액션 아이템으로 재해석한다.
function MyChannelDiagnosis({ analysis }) {
  const scores = analysis?.scores;
  if (!scores) return null;
  const timing = analysis.uploadTiming;
  const hits = analysis.hitVideos;

  const items = [];
  if (scores.riseScore >= 60) {
    items.push({ tone: "good", text: `상승 흐름이 좋아요 — 최근 영상이 이전보다 잘 나가는 중입니다 (상승 지표 ${scores.riseScore}점). 지금 페이스를 유지하세요.` });
  } else if (scores.riseScore < 45) {
    items.push({ tone: "warn", text: `최근 영상 반응이 이전 대비 약해지고 있어요 (상승 지표 ${scores.riseScore}점). 아래 히트 공식과 업로드 타이밍을 점검해보세요.` });
  }
  if (scores.likeRate < 1.5) {
    items.push({ tone: "warn", text: `참여율(좋아요 ${scores.likeRate}%)이 낮은 편이에요. 영상 끝에 좋아요/댓글 유도 멘트, 댓글 고정으로 반응을 끌어올려 보세요.` });
  } else {
    items.push({ tone: "good", text: `참여율(좋아요 ${scores.likeRate}%)이 건강한 수준입니다.` });
  }
  if (timing?.bestWeekday && timing?.bestHourBlock) {
    items.push({ tone: "action", text: `이 채널이 가장 잘 터진 슬롯은 ${timing.bestWeekday.label}요일 ${timing.bestHourBlock.label}입니다. 다음 업로드를 이 시간대에 맞춰보세요.` });
  }
  if (hits?.videos?.length) {
    const traits = hits.traits || {};
    items.push({
      tone: "action",
      text: `중앙값 대비 3배 이상 터진 영상이 ${hits.hitCount}개 있어요. 공통점: 쇼츠 비중 ${traits.shortsShare ?? "-"}% · 평균 길이 ${traits.avgDurationSec ?? "-"}초${traits.bestUploadBlock ? ` · ${traits.bestUploadBlock} 업로드` : ""}. 이 공식을 반복하세요.`,
    });
  }
  if (scores.shortsRatio < 50) {
    items.push({ tone: "info", text: `최근 영상 중 쇼츠 비중이 ${scores.shortsRatio}%입니다. 쇼츠 중심 성장 전략이라면 비중을 더 높이는 걸 고려하세요.` });
  }

  const toneStyle = {
    good: "border-[var(--vp-positive-border)] bg-[var(--vp-positive-soft)]",
    warn: "border-[var(--vp-border)] bg-[var(--vp-soft)]",
    action: "border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)]",
    info: "border-[var(--vp-border)] bg-[var(--vp-soft)]",
  };

  return (
    <section className="rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-panel)] p-5">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--vp-text)]">
        <Zap className="size-5 text-[var(--vp-accent)]" />
        내 채널 진단
      </h3>
      <p className="mt-1 text-sm text-[var(--vp-muted-text)]">이 채널을 내 채널로 설정했습니다. 분석 결과를 실행 항목으로 요약했어요.</p>
      <div className="mt-4 space-y-2.5">
        {items.map((item, index) => (
          <div key={index} className={`rounded-md border px-4 py-3 text-sm leading-6 text-[var(--vp-text)] ${toneStyle[item.tone]}`}>
            {item.text}
          </div>
        ))}
      </div>
    </section>
  );
}

// 채널 비교함: 담아둔 채널(최대 3개)의 핵심 지표를 나란히 본다.
// 분석 캐시(6시간)를 재활용하므로 캐시 히트 시 API 소비와 일일 한도 차감이 없다.
function CompareSection({ compareList, setCompareList, onAnalyze }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  async function loadComparison() {
    setOpen(true);
    setLoading(true);
    try {
      const results = await Promise.all(
        compareList.map((item) =>
          fetch("/api/channel-analysis", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ channelId: item.channelId }),
          })
            .then((response) => (response.ok ? response.json() : null))
            .catch(() => null)
        )
      );
      setRows(results.filter(Boolean));
    } finally {
      setLoading(false);
    }
  }

  function removeItem(channelId) {
    const next = compareList.filter((item) => item.channelId !== channelId);
    setCompareList(next);
    writeStorage("viewpickCompare", next);
    setRows((current) => current.filter((row) => row.channel?.channelId !== channelId));
  }

  if (!compareList.length) return null;

  const COMPARE_ROWS = [
    ["구독자", (a) => fmtCompact(a.channel?.subscriberCount)],
    ["기회 점수", (a) => `${a.scores?.gemScore}점 · ${a.scores?.grade}`],
    ["상승 지표", (a) => `${a.scores?.riseScore}점`],
    ["평균 조회수", (a) => fmtCompact(a.scores?.avgViews)],
    ["조회/구독 비율", (a) => `${a.scores?.viewSubRatio}%`],
    ["참여율(좋아요)", (a) => `${a.scores?.likeRate}%`],
    ["쇼츠 비중", (a) => `${a.scores?.shortsRatio}%`],
    ["월 예상 쇼츠 수익", (a) => fmtWon(a.scores?.estimatedShortsRevenue)],
  ];

  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--vp-text)]">
          <BarChart3 className="size-5 text-[var(--vp-accent)]" />
          채널 비교함
          <span className="text-sm font-normal text-[var(--vp-muted-text)]">({compareList.length}/3)</span>
        </h3>
        <Button
          className="h-9 rounded-md bg-[var(--vp-accent)] px-4 text-sm font-bold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]"
          onClick={loadComparison}
          disabled={loading || compareList.length < 2}
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : "나란히 비교"}
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {compareList.map((item) => (
          <span key={item.channelId} className="flex items-center gap-1.5 rounded-full border border-[var(--vp-border)] px-3 py-1 text-xs font-semibold text-[var(--vp-text)]">
            {item.title}
            <button className="text-[var(--vp-muted-text)] hover:text-[var(--vp-accent)]" onClick={() => removeItem(item.channelId)}>✕</button>
          </span>
        ))}
        {compareList.length < 2 && <span className="text-xs text-[var(--vp-muted-text)]">채널을 하나 더 담으면 비교할 수 있어요</span>}
      </div>
      {open && rows.length >= 2 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-[var(--vp-border)] text-left text-[var(--vp-muted-text)]">
                <th className="py-2 pr-4 font-semibold">지표</th>
                {rows.map((row) => (
                  <th key={row.channel.channelId} className="py-2 pr-4 font-semibold text-[var(--vp-text)]">
                    <button className="hover:text-[var(--vp-accent)]" onClick={() => onAnalyze(row.channel.title, { channelId: row.channel.channelId })}>
                      {row.channel.title}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map(([label, getter]) => (
                <tr key={label} className="border-b border-[var(--vp-border)] last:border-b-0">
                  <td className="py-2.5 pr-4 text-[var(--vp-muted-text)]">{label}</td>
                  {rows.map((row) => (
                    <td key={row.channel.channelId} className="py-2.5 pr-4 font-semibold text-[var(--vp-text)]">{getter(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DiscoverChannels({ accessPlan, favorites, onFavorite, onRequirePro, onAnalyze }) {
  const [region, setRegion] = useState("KR");
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("all");
  const [subRange, setSubRange] = useState("all");
  const [sort, setSort] = useState("score");
  const [search, setSearch] = useState("");
  // 60장을 한 번에 그리면 세로 13,000px — 24장씩, 필터가 바뀌면 처음부터 (2026-10-10 화면별 채점)
  const [visibleCount, setVisibleCount] = useState(24);
  useEffect(() => {
    setVisibleCount(24);
  }, [region, category, subRange, sort, search]);

  const regionOptions = REGIONS.map((item) => ({
    ...item,
    locked: item.plan === "pro" && accessPlan !== "pro",
  }));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/discover-channels?region=${region}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "채널을 불러오지 못했습니다.");
        if (!cancelled) setChannels(data.channels || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [region]);

  function handleRegionChange(nextRegion) {
    const option = regionOptions.find((item) => item.code === nextRegion);
    if (option?.locked) {
      onRequirePro?.();
      return;
    }
    setRegion(nextRegion);
  }

  const filtered = useMemo(() => {
    const range = DISCOVER_SUB_RANGES.find((item) => item.key === subRange);
    const keyword = search.trim().toLowerCase();
    let list = channels.filter((channel) => {
      if (category !== "all" && channel.category !== category) return false;
      if (range && range.key !== "all") {
        if (!channel.enriched) return false;
        if (channel.subscriberCount < range.min || channel.subscriberCount >= range.max) return false;
      }
      if (keyword && !channel.title.toLowerCase().includes(keyword)) return false;
      return true;
    });
    const sorters = {
      score: (a, b) => b.score - a.score,
      newest: (a, b) => (b.firstSeenAt || "").localeCompare(a.firstSeenAt || ""),
      ratio: (a, b) => b.viewSubRatio - a.viewSubRatio,
      avgViews: (a, b) => b.avgViews - a.avgViews,
      smallSub: (a, b) => (a.enriched ? a.subscriberCount : Infinity) - (b.enriched ? b.subscriberCount : Infinity),
      young: (a, b) => (a.channelAgeDays ?? Infinity) - (b.channelAgeDays ?? Infinity),
    };
    return [...list].sort(sorters[sort] || sorters.score);
  }, [channels, category, subRange, sort, search]);

  const newCount = useMemo(() => filtered.filter((channel) => channel.isNew).length, [filtered]);
  const categoryLabel = (key) => DISCOVER_CATEGORIES.find((item) => item.key === key)?.label || "기타";

  return (
    <div className="space-y-5">
      <section data-usage="discover-list" className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
        <div className="grid gap-0 divide-y divide-[var(--vp-border)] lg:grid-cols-[0.7fr_1.3fr] lg:divide-x lg:divide-y-0">
          <FilterGroup label="국가" options={regionOptions} value={region} onChange={handleRegionChange} valueKey="code" />
          <FilterGroup label="카테고리" options={DISCOVER_CATEGORIES} value={category} onChange={setCategory} valueKey="key" />
        </div>
        <div className="flex flex-col gap-3 border-t border-[var(--vp-border)] px-4 py-3 md:flex-row md:items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--vp-muted-text)]">구독자</span>
            {DISCOVER_SUB_RANGES.map((item) => (
              <button
                key={item.key}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  subRange === item.key
                    ? "border-black bg-black text-white"
                    : "border-[var(--vp-border)] text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                }`}
                onClick={() => setSubRange(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex flex-1 items-center gap-2 md:justify-end">
            <input
              className="h-9 w-full max-w-xs rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 text-sm text-[var(--vp-text)] vp-focus-ring outline-none placeholder:text-[var(--vp-muted-text)] focus:border-[var(--vp-accent)]/60"
              placeholder="채널명으로 검색"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className="vp-focus-ring h-9 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-2 text-sm text-[var(--vp-text)] outline-none"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {DISCOVER_SORTS.map((item) => (
                <option key={item.key} value={item.key}>{item.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="text-sm text-[var(--vp-muted-text)]">
        {fmtNumber(filtered.length)}개 채널 · 최근 7일 업로드 기준 · 12시간마다 갱신
        {newCount > 0 && <span className="font-semibold text-[var(--vp-accent)]"> · 48시간 내 새로 발견 {newCount}개</span>}
      </div>

      {error && <div className="rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-4 py-3 text-sm font-semibold text-[var(--vp-accent)]">{error}</div>}
      {loading && <EmptyState icon={Loader2} title="채널을 불러오는 중입니다" description="수집된 Shorts에서 채널을 역추적하고 있습니다." spin />}
      {!loading && !error && filtered.length === 0 && (
        <EmptyState icon={Gem} title="조건에 맞는 채널이 없습니다" description="필터를 넓혀보거나 다른 카테고리를 선택해보세요." />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {!loading && filtered.slice(0, visibleCount).map((channel, index) => {
          const isFavorite = favorites.includes(channel.channelId);
          const evidenceMultiplier =
            channel.enriched && channel.subscriberCount > 0 && channel.bestVideo
              ? Math.round(channel.bestVideo.viewCount / channel.subscriberCount)
              : 0;
          return (
            <div key={channel.channelId} className="group grid grid-cols-[140px_1fr] overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] transition hover:border-[color:var(--vp-accent)]/60 md:grid-cols-[180px_1fr]">
              {/* 발견 근거가 된 실제 영상 — 벤치마킹 툴과 달리 '왜 이 채널인가'를 영상으로 증명 */}
              <a href={channel.bestVideo?.url || channel.url} target="_blank" rel="noreferrer" className="relative block bg-[var(--vp-soft)]">
                {channel.bestVideo?.thumbnail ? (
                  <img className="h-full w-full object-cover" src={channel.bestVideo.thumbnail} alt="" />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl font-bold text-[var(--vp-muted-text)]">{channel.title.slice(0, 1)}</div>
                )}
                <span className="absolute left-1.5 top-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white">#{index + 1}</span>
                {evidenceMultiplier >= 3 && (
                  <span className="absolute bottom-1.5 left-1.5 rounded-md bg-[var(--vp-accent)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-on-accent)]">
                    구독자의 {fmtNumber(evidenceMultiplier)}배 조회
                  </span>
                )}
              </a>

              <div className="flex min-w-0 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {channel.thumbnail && (
                      <img className="size-8 shrink-0 rounded-full border border-[var(--vp-border)] object-cover" src={channel.thumbnail} alt="" />
                    )}
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-bold text-[var(--vp-text)]">{channel.title}</span>
                        {channel.isNew && (
                          <span className="shrink-0 rounded-md bg-[var(--vp-accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--vp-on-accent)]">NEW</span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--vp-muted-text)]">
                        <span>{categoryLabel(channel.category)}</span>
                        {channel.channelAgeDays !== null && channel.channelAgeDays <= 365 && (
                          <span className="font-semibold text-[var(--vp-accent)]">· 신생</span>
                        )}
                        {channel.enriched && <span>· 구독 {fmtCompact(channel.subscriberCount)}</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    className="shrink-0 text-[var(--vp-muted-text)] transition hover:text-[var(--vp-accent)]"
                    onClick={() => onFavorite({ channelId: channel.channelId, title: channel.title, thumbnail: channel.thumbnail })}
                    title={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 (매일 자동 추적)"}
                  >
                    {isFavorite ? <BookmarkCheck className="size-5 text-[var(--vp-accent)]" /> : <Bookmark className="size-5" />}
                  </button>
                </div>

                <p className="mt-2.5 line-clamp-2 text-sm leading-5 text-[var(--vp-muted-text)]">
                  {channel.enriched && channel.subscriberCount > 0 && channel.bestVideo ? (
                    evidenceMultiplier >= 2 ? (
                      <>구독자 {fmtCompact(channel.subscriberCount)}명 채널에서 <span className="font-bold text-[var(--vp-text)]">{fmtCompact(channel.bestVideo.viewCount)}회</span>가 터졌습니다 — 알고리즘이 미는 신호입니다.</>
                    ) : (
                      <>최근 Shorts 평균 <span className="font-bold text-[var(--vp-text)]">{fmtCompact(channel.avgViews)}회</span> — 구독자 규모 대비 꾸준한 반응입니다.</>
                    )
                  ) : (
                    <>최근 수집된 Shorts {channel.collectedVideoCount}개 · 평균 {fmtCompact(channel.avgViews)}회 — 구독자 정보 집계 중.</>
                  )}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-[var(--vp-muted-text)]">
                  <span className="flex items-baseline gap-1 text-[var(--vp-text)]">
                    <span className={`brut-num text-2xl leading-none ${channel.score >= 70 ? "text-[#FF3D00]" : ""}`}>{channel.score}</span>
                    <span className="font-bold">점 · {channel.grade}</span>
                  </span>
                  <span>평균 {fmtCompact(channel.avgViews)}회</span>
                  <span
                    className={channel.category === "senior" ? "cursor-help" : undefined}
                    title={channel.category === "senior" ? MASS_PRODUCED_REVENUE_NOTE : undefined}
                  >
                    월 추정 {fmtManWon(channel.estimatedMonthlyRevenue)}
                    {channel.category === "senior" && <span className="opacity-70"> · 과대평가 가능</span>}
                  </span>
                  <button
                    className="ml-auto flex items-center gap-0.5 text-sm font-bold text-[var(--vp-accent)] hover:text-[var(--vp-text)]"
                    onClick={() => onAnalyze(channel.title, { channelId: channel.channelId })}
                  >
                    상세 분석
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {!loading && filtered.length > visibleCount && (
          <div className="md:col-span-2 xl:col-span-3">
            <button
              type="button"
              className="border-2 border-black bg-white px-5 py-3 text-sm font-semibold hover:bg-black hover:text-white"
              onClick={() => setVisibleCount((current) => current + 24)}
            >
              다음 24개 보기 ({visibleCount}/{filtered.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const MOMENTUM_ALERT_THRESHOLD = 5000; // 시간당 조회수 증가율이 이 값을 넘으면 떡상으로 판단

function TopicSearchPanel({ region, onAnalyze, trackedIds, onTrackVideo }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    const q = query.trim();
    if (q.length < 2) {
      setError("검색어는 2자 이상 입력해주세요.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/topic-search?q=${encodeURIComponent(q)}&region=${region}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "검색에 실패했습니다.");
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const summary = result?.summary;
  const weeklyDelta =
    summary && summary.avgLastWeek > 0
      ? Math.round(((summary.avgThisWeek - summary.avgLastWeek) / summary.avgLastWeek) * 100)
      : null;

  return (
    <section data-tour="tour-topic-search" data-usage="topic-search" className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
          <Search className="size-4 text-[var(--vp-accent)]" />
          소재 검색
        </div>
        <div className="flex flex-1 gap-2">
          <Input
            className="h-9 flex-1 border-[var(--vp-border)] bg-[var(--vp-panel)] text-sm text-[var(--vp-text)] placeholder:text-[var(--vp-muted-text)]"
            value={query}
            placeholder='궁금한 소재를 입력하세요 — 예: "참교육", "고양이", "농구"'
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") search();
            }}
          />
          <Button className="h-9 rounded-md bg-[var(--vp-accent)] px-4 text-sm font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]" onClick={search} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : "검색"}
          </Button>
        </div>
        <span className="text-[11px] text-[var(--vp-muted-text)]">최근 14일 수집 데이터 기준 · API 소모 없음</span>
      </div>
      {error && <p className="mt-2 text-xs text-[var(--vp-negative)]">{error}</p>}

      {result && !summary && (
        <p className="mt-3 text-sm text-[var(--vp-muted-text)]">"{result.query}" 소재로 수집된 Shorts가 없습니다. 아직 알고리즘 상위에 오르지 못한 소재이거나, 다른 표현으로 검색해보세요.</p>
      )}

      {summary && (
        <>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-[var(--vp-accent-soft)] px-2.5 py-1 font-bold text-[var(--vp-accent)]">영상 {summary.videoCount}개</span>
            <span className="rounded-full bg-[var(--vp-soft)] px-2.5 py-1 font-semibold text-[var(--vp-text)]">채널 {summary.channelCount}개</span>
            <span className="rounded-full bg-[var(--vp-soft)] px-2.5 py-1 font-semibold text-[var(--vp-text)]">평균 {fmtCompact(summary.avgViews)}회</span>
            <span className="rounded-full bg-[var(--vp-soft)] px-2.5 py-1 font-semibold text-[var(--vp-text)]">최고 {fmtCompact(summary.maxViews)}회</span>
            {weeklyDelta !== null && (
              <span className={`rounded-full px-2.5 py-1 font-bold ${weeklyDelta >= 0 ? "bg-black text-white" : "bg-[var(--vp-info-soft)] text-[var(--vp-info)]"}`}>
                이번 주 평균 {weeklyDelta >= 0 ? "+" : ""}{weeklyDelta}%
              </span>
            )}
            <span className="rounded-full bg-[var(--vp-soft)] px-2.5 py-1 text-[var(--vp-muted-text)]">이번 주 {summary.thisWeekCount}개 · 지난주 {summary.lastWeekCount}개</span>
          </div>
          <div className="mt-3 overflow-hidden rounded-md border border-[var(--vp-border)]">
            {result.videos.map((video, index) => (
              <div key={video.videoId} className="flex items-center gap-3 border-b border-[var(--vp-border)] px-3 py-2 last:border-b-0 hover:bg-[var(--vp-hover)]">
                <span className="brut-num w-5 text-center text-lg leading-none text-[var(--vp-text)]">{index + 1}</span>
                <a href={video.url} target="_blank" rel="noreferrer" className="block shrink-0 overflow-hidden rounded-md border border-[var(--vp-border)]">
                  <img className="aspect-video w-16 object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
                </a>
                <div className="min-w-0 flex-1">
                  <a className="line-clamp-2 text-sm font-bold leading-snug text-[var(--vp-text)] hover:text-[var(--vp-accent)]" href={video.url} target="_blank" rel="noreferrer" title={video.title}>
                    {video.title}
                  </a>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--vp-muted-text)]">
                    <button className="hover:text-[var(--vp-accent)]" onClick={() => onAnalyze(video.channelTitle, { channelId: video.channelId })}>
                      {video.channelTitle}
                    </button>
                    <span className="font-bold text-[var(--vp-accent)]">조회 {fmtCompact(video.viewCount)}</span>
                    {video.momentum?.viewsPerHour > 0 && (
                      <span className="flex items-center gap-0.5 font-semibold text-[var(--vp-accent)]">
                        <TrendingUp className="size-3" />+{fmtCompact(video.momentum.viewsPerHour)}/시간
                      </span>
                    )}
                    {video.momentum?.accelerating && (
                      <span className="flex items-center gap-0.5 font-bold text-[var(--vp-accent)]"><Zap className="size-3" />가속</span>
                    )}
                  </div>
                </div>
                <button
                  className={`shrink-0 rounded-md p-1 transition hover:bg-[var(--vp-soft)] ${trackedIds.has(video.videoId) ? "text-[var(--vp-accent)]" : "text-[var(--vp-muted-text)]"}`}
                  title={trackedIds.has(video.videoId) ? "추적 해제" : "영상 추적"}
                  onClick={() => onTrackVideo(video)}
                >
                  {trackedIds.has(video.videoId) ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function TagBoard({ videos, region, setRegion, accessPlan, onRequirePro, onOpenTag, onAnalyze, trackedVideos, onTrackVideo }) {
  const [sortKey, setSortKey] = useState("views");
  const trackedIds = useMemo(() => new Set((trackedVideos || []).map((item) => item.videoId)), [trackedVideos]);
  const regionOptions = REGIONS.map((item) => ({
    ...item,
    locked: item.plan === "pro" && accessPlan !== "pro",
  }));

  // 보드에 이미 로드된 수집 캐시(최근 3일 내 영상만 수집됨)를 태그로 묶는다 — 추가 API 0회.
  const groups = useMemo(() => {
    return TOP_TAG_FILTERS.filter((tag) => tag.key !== "all")
      .map((tag) => {
        const matched = videos.filter((video) => matchesTopTag(video, tag.key));
        const sorted = [...matched].sort(
          sortKey === "momentum"
            ? (a, b) =>
                (b.momentum?.recentViewsPerHour || b.momentum?.viewsPerHour || 0) -
                (a.momentum?.recentViewsPerHour || a.momentum?.viewsPerHour || 0)
            : (a, b) => (b.viewCount || 0) - (a.viewCount || 0)
        );
        return { tag, videos: sorted.slice(0, 5), total: matched.length };
      })
      .filter((group) => group.videos.length > 0)
      .sort((a, b) => b.total - a.total);
  }, [videos, sortKey]);

  function handleRegionChange(nextRegion) {
    const option = regionOptions.find((item) => item.code === nextRegion);
    if (option?.locked) {
      onRequirePro?.();
      return;
    }
    setRegion(nextRegion);
  }

  return (
    <div className="space-y-5">
      <section data-usage="tag-trends" className="flex flex-col gap-3 rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em] text-[var(--vp-text)]">니치별 지금 인기</h2>
          <p className="mt-1 text-xs text-[var(--vp-muted-text)]">최근 3일 내 수집된 Shorts만 집계 — 오래된 영상은 애초에 제외됩니다</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--vp-border)] p-0.5">
            {regionOptions.map((option) => (
              <button
                key={option.code}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  region === option.code
                    ? "bg-black text-white"
                    : "text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                }`}
                onClick={() => handleRegionChange(option.code)}
              >
                {option.code}
                {option.locked && " 🔒"}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-[var(--vp-border)] p-0.5">
            {[
              { key: "views", label: "조회수순" },
              { key: "momentum", label: "상승 속도순" },
            ].map((option) => (
              <button
                key={option.key}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  sortKey === option.key
                    ? "bg-black text-white"
                    : "text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                }`}
                onClick={() => setSortKey(option.key)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <TopicSearchPanel region={region} onAnalyze={onAnalyze} trackedIds={trackedIds} onTrackVideo={onTrackVideo} />

      {groups.length === 0 && (
        <EmptyState
          icon={Flame}
          title="집계할 영상이 아직 없습니다"
          description="수집 데이터가 쌓이면 태그별 인기 영상이 표시됩니다. Shorts 300에서 새로고침을 눌러보세요."
        />
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        {groups.map(({ tag, videos: tagVideos, total }) => (
          <section key={tag.key} className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
                <Flame className="size-4 text-[var(--vp-accent)]" />
                {tag.label}
                <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">{total}개</span>
              </h3>
              <button className="text-xs font-semibold text-[var(--vp-accent)] hover:underline" onClick={() => onOpenTag(tag.key)}>
                전체 보기 →
              </button>
            </div>
            {tagVideos.map((video, index) => (
              <div key={video.videoId} className="flex items-center gap-3 border-b border-[var(--vp-border)] px-4 py-2.5 last:border-b-0 hover:bg-[var(--vp-hover)]">
                <span className="brut-num w-5 text-center text-lg leading-none text-[var(--vp-text)]">{index + 1}</span>
                <a href={video.url} target="_blank" rel="noreferrer" className="relative block shrink-0 overflow-hidden rounded-md border border-[var(--vp-border)]">
                  <img className="aspect-video w-20 object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
                </a>
                <div className="min-w-0 flex-1">
                  <a className="line-clamp-2 text-sm font-bold leading-snug text-[var(--vp-text)] hover:text-[var(--vp-accent)]" href={video.url} target="_blank" rel="noreferrer" title={video.title}>
                    {video.title}
                  </a>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--vp-muted-text)]">
                    <button className="hover:text-[var(--vp-accent)]" onClick={() => onAnalyze(video.channelTitle, { channelId: video.channelId })}>
                      {video.channelTitle}
                    </button>
                    <span className="font-bold text-[var(--vp-accent)]">조회 {fmtCompact(video.viewCount)}</span>
                    {video.momentum?.viewsPerHour > 0 && (
                      <span className="flex items-center gap-0.5 font-semibold text-[var(--vp-accent)]">
                        <TrendingUp className="size-3" />+{fmtCompact(video.momentum.viewsPerHour)}/시간
                      </span>
                    )}
                    {video.momentum?.accelerating && (
                      <span className="flex items-center gap-0.5 font-bold text-[var(--vp-accent)]">
                        <Zap className="size-3" />가속
                      </span>
                    )}
                    <span>{fmtDate(video.publishedAt)}</span>
                  </div>
                </div>
                <button
                  className={`shrink-0 rounded-md p-1 transition hover:bg-[var(--vp-soft)] ${
                    trackedIds.has(video.videoId) ? "text-[var(--vp-accent)]" : "text-[var(--vp-muted-text)]"
                  }`}
                  title={trackedIds.has(video.videoId) ? "추적 해제" : "영상 추적 — 성장 곡선을 계속 기록합니다"}
                  onClick={() => onTrackVideo(video)}
                >
                  {trackedIds.has(video.videoId) ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                </button>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function Top300({ region, setRegion, filter, setFilter, tag, setTag, excludeSenior, onToggleExcludeSenior, videos, rawCount, loading, updatedAt, notice, accessPlan, onRequirePro, onRefresh, onAnalyze, trackedVideos, onTrackVideo }) {
  const [expandedSpark, setExpandedSpark] = useState("");
  // 300행을 한 번에 그리면 세로 36,000px — 100행씩 보여주고 "다음 100개"로 잇는다. 필터가 바뀌면 처음부터 (2026-10-10 화면별 채점)
  const [visibleCount, setVisibleCount] = useState(100);
  useEffect(() => {
    setVisibleCount(100);
  }, [region, filter, tag, excludeSenior, videos.length]);
  const [sparkHistory, setSparkHistory] = useState({});
  const trackedIds = useMemo(() => new Set((trackedVideos || []).map((item) => item.videoId)), [trackedVideos]);
  // 영상 추적을 한 번도 안 써본 사용자에게만 보드 상단에서 기능을 소개한다.
  const [trackHintDismissed, setTrackHintDismissed] = useState(() => readStorage("viewpickTrackHintDismissed", false));

  function toggleSparkline(videoId) {
    const next = expandedSpark === videoId ? "" : videoId;
    setExpandedSpark(next);
    if (next && !sparkHistory[videoId]) {
      fetch(`/api/video-history?ids=${encodeURIComponent(videoId)}`)
        .then((response) => (response.ok ? response.json() : null))
        .then((payload) => {
          if (payload) setSparkHistory((current) => ({ ...current, [videoId]: payload.history?.[videoId] || [] }));
        })
        .catch(() => {});
    }
  }

  // Web Push(백그라운드 알림): HTTPS + 서버 VAPID 키가 있어야 켜진다. 조건 미충족 시 안내만.
  const pushSupported =
    typeof window !== "undefined" && window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window;
  const [pushKey, setPushKey] = useState("");
  const [pushOn, setPushOn] = useState(false);
  const [pushMsg, setPushMsg] = useState("");

  useEffect(() => {
    if (!pushSupported) return;
    fetch("/api/push/public-key")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data?.enabled || !data.publicKey) return;
        setPushKey(data.publicKey);
        navigator.serviceWorker
          .getRegistration()
          .then((registration) => registration?.pushManager.getSubscription())
          .then((subscription) => {
            if (subscription) setPushOn(true);
          })
          .catch(() => {});
      })
      .catch(() => {});
  }, []);

  async function togglePush() {
    if (!pushSupported) {
      setPushMsg("백그라운드 알림은 HTTPS(도메인 적용) 후 사용할 수 있습니다. 지금은 탭을 열어둔 상태의 떡상 알림을 이용해주세요.");
      return;
    }
    if (!pushKey) {
      setPushMsg("서버에 푸시 키가 아직 설정되지 않았습니다.");
      return;
    }
    try {
      if (pushOn) {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await fetch("/api/push/unsubscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          }).catch(() => {});
          await subscription.unsubscribe();
        }
        setPushOn(false);
        setPushMsg("");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushMsg("브라우저 알림 권한을 허용해야 백그라운드 알림을 받을 수 있습니다.");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(pushKey),
      });
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (!response.ok) throw new Error("subscribe failed");
      setPushOn(true);
      setPushMsg("등록 완료 — 이제 탭을 닫아도 가속 영상이 감지되면 알림이 옵니다.");
    } catch {
      setPushMsg("푸시 등록에 실패했습니다. 잠시 후 다시 시도해주세요.");
    }
  }

  function exportBoardCsv() {
    if (accessPlan !== "pro") {
      onRequirePro?.();
      return;
    }
    downloadCsv(`clipscope-board-${region}-${new Date().toISOString().slice(0, 10)}.csv`, buildBoardCsv(videos));
  }
  const selectedTag = TOP_TAG_FILTERS.find((item) => item.key === tag);
  const [trends, setTrends] = useState([]);
  const [topics, setTopics] = useState([]);
  const [expandedTopic, setExpandedTopic] = useState("");
  // "지금 먹히는 소재" 보드 전체 접기/펼치기 — 기본 접힘, 선택을 기억한다.
  const [topicsOpen, setTopicsOpen] = useState(() => readStorage("viewpickTopicsOpen", false));
  const [alertOn, setAlertOn] = useState(() => readStorage("viewpickMomentumAlert", false));
  const [alertThreshold, setAlertThreshold] = useState(() => readStorage("viewpickAlertThreshold", MOMENTUM_ALERT_THRESHOLD));
  const regionOptions = REGIONS.map((item) => ({
    ...item,
    locked: item.plan === "pro" && accessPlan !== "pro",
  }));

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/tag-trends?region=${region}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data?.trends) setTrends(data.trends);
      })
      .catch(() => {});
    fetch(`/api/trending-topics?region=${region}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data?.topics) setTopics(data.topics);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [region]);

  useEffect(() => {
    writeStorage("viewpickMomentumAlert", alertOn);
  }, [alertOn]);

  useEffect(() => {
    writeStorage("viewpickAlertThreshold", alertThreshold);
  }, [alertThreshold]);

  // 떡상 알림: 실측 모멘텀이 임계치를 넘는 새 영상을 브라우저 알림으로 알려준다.
  useEffect(() => {
    if (!alertOn || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const notified = readStorage("viewpickNotifiedVideos", []);
    const fresh = videos
      .filter((video) => video.momentum?.viewsPerHour >= alertThreshold && !notified.includes(video.videoId))
      .slice(0, 3);
    if (!fresh.length) return;
    fresh.forEach((video) => {
      try {
        new Notification("CLIPSCOPE 떡상 감지", {
          body: `${video.title.slice(0, 60)} — 시간당 +${fmtCompact(video.momentum.viewsPerHour)}회 상승 중`,
        });
      } catch {
        // 알림 생성 실패는 무시
      }
    });
    writeStorage("viewpickNotifiedVideos", [...notified, ...fresh.map((video) => video.videoId)].slice(-200));
  }, [alertOn, videos]);

  function toggleAlert() {
    if (!alertOn && typeof Notification !== "undefined" && Notification.permission !== "granted") {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") setAlertOn(true);
      });
      return;
    }
    setAlertOn((current) => !current);
  }
  function handleRegionChange(nextRegion) {
    const option = regionOptions.find((item) => item.code === nextRegion);
    if (option?.locked) {
      onRequirePro?.();
      return;
    }
    setRegion(nextRegion);
  }
  return (
    <div className="space-y-5">
      <section data-tour="tour-board" data-usage="board" className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
        <div className="flex flex-col gap-3 border-b border-[var(--vp-border)] px-4 py-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em] text-[var(--vp-text)]">Shorts 300 보드</h2>
            <p className="mt-1 text-xs text-[var(--vp-muted-text)]">
              {updatedAt ? `${new Date(updatedAt).toLocaleTimeString("ko-KR")} 업데이트` : "업데이트 대기"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={`flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition ${
                alertOn
                  ? "border-black bg-black text-white"
                  : "border-[var(--vp-border)] text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
              }`}
              onClick={toggleAlert}
              title="시간당 조회수 증가율이 높은 영상이 감지되면 브라우저 알림을 보냅니다"
            >
              <Zap className="size-4" />
              떡상 알림 {alertOn ? "ON" : "OFF"}
            </button>
            <button
              className={`flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition ${
                pushOn
                  ? "border-black bg-black text-white"
                  : "border-[var(--vp-border)] text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
              }`}
              onClick={togglePush}
              title="탭을 닫아도 수집기가 가속 영상을 감지하면 알림을 보냅니다 (HTTPS 필요)"
            >
              {pushOn ? <BellRing className="size-4" /> : <Bell className="size-4" />}
              백그라운드 {pushOn ? "ON" : "OFF"}
            </button>
            <button
              className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--vp-border)] px-3 text-sm font-semibold text-[var(--vp-muted-text)] transition hover:text-[var(--vp-text)]"
              onClick={exportBoardCsv}
              title="현재 필터의 보드를 CSV로 내려받습니다 (Pro)"
            >
              <Download className="size-4" />
              CSV
            </button>
            {alertOn && (
              <select
                className="h-8 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-2 text-sm font-semibold text-[var(--vp-text)]"
                value={alertThreshold}
                onChange={(event) => setAlertThreshold(Number(event.target.value))}
                title="시간당 조회수 증가율이 이 값을 넘으면 알림"
              >
                <option value={1000}>시간당 +1천</option>
                <option value={3000}>시간당 +3천</option>
                <option value={5000}>시간당 +5천</option>
                <option value={10000}>시간당 +1만</option>
                <option value={30000}>시간당 +3만</option>
              </select>
            )}
            <Button className="h-8 gap-2 rounded-md bg-[var(--vp-accent)] px-3 text-sm font-semibold text-[var(--vp-on-accent)] hover:bg-[var(--vp-accent-strong)]" onClick={onRefresh} disabled={loading}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              새로고침
            </Button>
          </div>
        </div>

        {pushMsg && (
          <div className="border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-4 py-2 text-xs text-[var(--vp-accent)]">{pushMsg}</div>
        )}

        <div className="grid gap-0 divide-y divide-[var(--vp-border)] lg:grid-cols-[0.85fr_0.85fr_1.3fr] lg:divide-x lg:divide-y-0">
          <FilterGroup label="국가" options={regionOptions} value={region} onChange={handleRegionChange} valueKey="code" />
          <FilterGroup label="형식" options={VIDEO_FILTERS} value={filter} onChange={setFilter} valueKey="key" />
          <FilterGroup label="태그" options={TOP_TAG_FILTERS} value={tag} onChange={setTag} valueKey="key" />
        </div>
      </section>

      {trends.some((trend) => trend.countThisWeek > 0) && (
        <section className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--vp-muted-text)]">
            <TrendingUp className="size-3.5 text-[var(--vp-accent)]" />
            니치 온도계
          </span>
          {trends
            .filter((trend) => trend.countThisWeek > 0)
            .map((trend) => (
              <button
                key={trend.key}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition hover:border-[color:var(--vp-accent)] ${
                  tag === trend.key ? "border-black bg-black text-white" : "border-[var(--vp-border)] text-[var(--vp-text)]"
                }`}
                onClick={() => setTag(trend.key)}
                title={`이번 주 평균 ${fmtCompact(trend.avgThisWeek)}회 · 중간 ${fmtCompact(trend.medianThisWeek)}회(변화율 기준) · 경쟁 영상 ${trend.countThisWeek}개${OCEAN_LABELS[trend.ocean] ? ` · ${OCEAN_LABELS[trend.ocean].desc}` : ""}`}
              >
                {OCEAN_LABELS[trend.ocean] && (
                  <span className={`mr-1 rounded-md px-1 py-px text-[10px] font-bold ${OCEAN_LABELS[trend.ocean].cls}`}>
                    {OCEAN_LABELS[trend.ocean].label}
                  </span>
                )}
                {trend.label}{" "}
                {trend.changePct !== null ? (
                  <span className={trend.changePct >= 0 ? "text-[var(--vp-accent)]" : "text-[var(--vp-negative)]"}>
                    {trend.changePct >= 500 ? "+500%↑" : trend.changePct <= -95 ? "-95%↓" : `${trend.changePct >= 0 ? "+" : ""}${trend.changePct}%`}
                  </span>
                ) : (
                  <span className="text-[var(--vp-muted-text)]">평균 {fmtCompact(trend.avgThisWeek)}회</span>
                )}
              </button>
            ))}
          <span className="ml-auto text-[11px] text-[var(--vp-muted-text)]">수요(평균 조회) × 공급(영상 수) 상대 비교 · 변화율은 중간값 기준</span>
        </section>
      )}

      {topics.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
          <button
            className={`flex w-full items-center justify-between gap-3 bg-[var(--vp-soft)] px-4 py-3 text-left transition hover:bg-[var(--vp-hover)] ${topicsOpen ? "border-b border-[var(--vp-border)]" : ""}`}
            onClick={() => {
              const next = !topicsOpen;
              setTopicsOpen(next);
              writeStorage("viewpickTopicsOpen", next);
            }}
            aria-expanded={topicsOpen}
          >
            <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[var(--vp-text)]">
              <Flame className="size-4 shrink-0 text-[var(--vp-accent)]" />
              지금 먹히는 소재
              {!topicsOpen && (
                <span className="flex min-w-0 items-center gap-1.5 overflow-hidden">
                  {topics.slice(0, 3).map((topic) => (
                    <span key={topic.word} className="shrink-0 rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">
                      {topic.word}
                    </span>
                  ))}
                  <span className="shrink-0 text-[11px] text-[var(--vp-muted-text)]">외 {Math.max(topics.length - 3, 0)}개</span>
                </span>
              )}
            </h3>
            <span className="flex shrink-0 items-center gap-2 text-xs text-[var(--vp-muted-text)]">
              <span className="hidden md:inline">{topicsOpen ? "최근 수집 Shorts 제목 기준 · 소재를 눌러 관련 영상 확인" : "펼쳐서 관련 영상 확인"}</span>
              <ChevronRight className={`size-4 transition-transform ${topicsOpen ? "rotate-90" : ""}`} />
            </span>
          </button>
          {topicsOpen && topics.map((topic, index) => (
            <div key={topic.word} className="border-b border-[var(--vp-border)] last:border-b-0">
              <button
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--vp-hover)]"
                onClick={() => setExpandedTopic(expandedTopic === topic.word ? "" : topic.word)}
              >
                <span className="w-6 text-center text-sm font-semibold text-[var(--vp-muted-text)]">{index + 1}</span>
                <span className="font-bold text-[var(--vp-text)]">{topic.word}</span>
                <span className="rounded-md bg-[var(--vp-soft)] px-1.5 py-0.5 text-[11px] text-[var(--vp-muted-text)]">{topic.channelCount}개 채널</span>
                <span className="ml-auto text-sm font-bold text-[var(--vp-accent)]">최고 {fmtCompact(topic.maxViews)}회</span>
                <ChevronRight className={`size-4 text-[var(--vp-muted-text)] transition-transform ${expandedTopic === topic.word ? "rotate-90" : ""}`} />
              </button>
              {expandedTopic === topic.word && (
                <div className="grid gap-3 bg-[var(--vp-soft)] p-4 md:grid-cols-3">
                  {topic.topVideos.map((video) => (
                    <a
                      key={video.videoId}
                      href={video.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex gap-3 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] p-2 transition hover:border-[color:var(--vp-accent)]"
                    >
                      <img className="aspect-video w-24 shrink-0 rounded-md object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
                      <div className="min-w-0">
                        <div className="line-clamp-2 text-xs font-bold text-[var(--vp-text)] group-hover:text-[var(--vp-accent)]">{video.title}</div>
                        <div className="mt-1 text-[11px] text-[var(--vp-muted-text)]">
                          {video.channelTitle} · {fmtCompact(video.viewCount)}회
                          {video.multiplier >= 2 && <span className="ml-1 font-bold text-[var(--vp-accent)]">채널 평균의 {video.multiplier}배</span>}
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {region === "KR" && <GrowthArchive />}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-3 text-sm text-[var(--vp-muted-text)]">
          <RefreshCw className="size-3.5 shrink-0 text-[var(--vp-accent)]" />
          <span>{notice}</span>
        </div>
      )}

      <AcceleratingStrip videos={videos} />

      <div className="overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)]">
        <div className="border-b border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-4 text-sm text-[var(--vp-muted-text)]">
          수집 {fmtNumber(rawCount)}개 · 표시 {fmtNumber(videos.length)}개
          {selectedTag?.key !== "all" && (
            <span className="ml-2 rounded-full bg-[var(--vp-accent-soft)] px-2 py-1 text-xs font-bold text-[var(--vp-accent)]">
              {selectedTag.label} 태그
            </span>
          )}
          {selectedTag?.key !== "senior" && (
            <label
              className="ml-3 inline-flex cursor-pointer select-none items-center gap-1.5 text-xs text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
              title="AI 양산형 시니어 사연극을 순위에서 잠시 숨깁니다. 시니어 사연 탭에서는 항상 볼 수 있어요."
            >
              <input type="checkbox" className="accent-[var(--vp-accent)]" checked={!!excludeSenior} onChange={onToggleExcludeSenior} />
              시니어 사연 제외
            </label>
          )}
          {selectedTag?.key === "senior" && (
            <div className="mt-2 rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-2 text-xs text-[var(--vp-muted-text)]">
              {MASS_PRODUCED_REVENUE_NOTE}
            </div>
          )}
          {trackedIds.size === 0 && !trackHintDismissed && !loading && videos.length > 0 && (
            <div className="mt-2 flex items-start justify-between gap-3 rounded-md border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-3 py-2.5 text-xs leading-relaxed text-[var(--vp-text)]">
              <span className="flex items-start gap-2">
                <Bookmark className="mt-0.5 size-3.5 shrink-0 text-[var(--vp-accent)]" />
                <span>
                  궁금한 영상은 <b className="text-[var(--vp-accent)]">영상 추적</b>을 눌러두세요 — 차트에서 사라진 뒤에도 12시간마다 조회수를
                  계속 기록해서, 반짝 바이럴인지 꾸준한 성장인지 <b>성장 곡선으로 확인</b>할 수 있어요. 추적한 영상은 내 활동 탭에 모입니다.
                </span>
              </span>
              <button
                className="shrink-0 font-bold text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                aria-label="안내 닫기"
                onClick={() => {
                  setTrackHintDismissed(true);
                  writeStorage("viewpickTrackHintDismissed", true);
                }}
              >
                ✕
              </button>
            </div>
          )}
        </div>
        {loading && <EmptyState icon={Loader2} title="Top300을 불러오는 중입니다" description="국가별 인기 영상 데이터를 조회하고 있습니다." spin />}
        {!loading && videos.length === 0 && (
          <EmptyState
            icon={Flame}
            title="표시할 영상이 없습니다"
            description="다른 태그를 선택하거나 전체 태그로 바꿔보세요. 수집 데이터가 부족하면 새로고침을 눌러주세요."
          />
        )}
        {!loading &&
          videos.slice(0, visibleCount).map((video, index) => (
            <div key={video.videoId} className="vp-row-lazy border-b border-[var(--vp-border)] last:border-b-0">
            <div className="grid grid-cols-[28px_96px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 bg-[var(--vp-panel)] p-3 transition hover:bg-[var(--vp-hover)] md:grid-cols-[48px_150px_1fr_auto] md:items-center md:gap-4">
              <div className="brut-num pt-0.5 text-center text-xl leading-none text-[var(--vp-text)] md:pt-0 md:text-2xl">{index + 1}</div>
              <a href={video.url} target="_blank" rel="noreferrer" className="relative block overflow-hidden rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)]">
                <img className="aspect-video w-full object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
                <span className="absolute bottom-1 right-1 rounded-md bg-black/80 px-1.5 py-0.5 text-xs text-white">{video.durationStr}</span>
              </a>
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {video.isShorts && filter !== "shorts" && <span className="rounded-md bg-black px-2 py-0.5 text-xs font-semibold text-white">SHORTS</span>}
                  {video.momentum?.viewsPerHour > 0 && (
                    <button
                      className="flex cursor-pointer items-center gap-1 rounded-md bg-[#FF3D00] px-2 py-0.5 text-xs font-bold text-white transition hover:bg-black"
                      title={`최근 ${video.momentum.hours}시간 동안 실제로 ${fmtCompact(video.momentum.deltaViews)}회 증가 (수집 스냅샷 ${video.momentum.samples}개 실측) — 클릭하면 성장 곡선이 열립니다`}
                      onClick={() => toggleSparkline(video.videoId)}
                    >
                      <TrendingUp className="size-3" />
                      시간당 +{fmtCompact(video.momentum.viewsPerHour)}
                      <ChevronRight className={`size-3 transition-transform ${expandedSpark === video.videoId ? "rotate-90" : ""}`} />
                    </button>
                  )}
                  {video.momentum?.accelerating && (
                    <span
                      className="flex items-center gap-1 rounded-md border border-black bg-white px-2 py-0.5 text-xs font-bold text-black"
                      title={`증가 속도 자체가 빨라지는 중 — 최근 시간당 +${fmtCompact(video.momentum.recentViewsPerHour)}회 (이전 구간 대비 +${fmtCompact(video.momentum.accelerationPerHour)}/h). 아직 순위가 낮아도 지금 막 터지기 시작한 신호입니다.`}
                    >
                      <Zap className="size-3" />
                      가속 중
                    </span>
                  )}
                  <span className="text-[13px] text-[var(--vp-muted-text)]">{fmtDate(video.publishedAt)}</span>
                </div>
                <a className="line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--vp-text)] hover:text-[var(--vp-accent)]" href={video.url} target="_blank" rel="noreferrer">
                  {video.title}
                </a>
                <div className="mt-2 flex flex-wrap gap-3 text-sm text-[var(--vp-muted-text)]">
                  <span>{video.channelTitle}</span>
                  <span className="font-medium text-[var(--vp-text)]">조회 {fmtCompact(video.viewCount)}</span>
                  <span>좋아요 {fmtCompact(video.likeCount)}</span>
                  {video.opportunity && (
                    <span className="font-medium text-[var(--vp-text)]">
                      기회 {video.opportunity.score}점 · {video.opportunity.grade}
                    </span>
                  )}
                  {video.estimatedRevenue && (
                    <span
                      className="cursor-help font-medium text-[var(--vp-muted-text)]"
                      title={`앞으로 30일간 추가될 조회수를 성장 모델로 추정한 뒤 ${REVENUE_BASIS_NOTE} 가운데 숫자는 평균(RPM 50) 기준입니다.${
                        matchesTagKeywords(video, "senior") ? ` ${MASS_PRODUCED_REVENUE_NOTE}` : ""
                      }`}
                    >
                      향후 30일 예상 {fmtWonRange(video.estimatedRevenue.low, video.estimatedRevenue.high) || fmtManWon(video.estimatedRevenue.mid)}
                      {matchesTagKeywords(video, "senior") && <span className="ml-1 font-semibold opacity-70">· 과대평가 가능</span>}
                    </span>
                  )}
                </div>
              </div>
              <div className="col-span-3 flex flex-row flex-wrap gap-2 md:col-span-1 md:flex-col">
                <Button
                  className="rounded-lg border border-black bg-white text-black hover:bg-black hover:text-white"
                  onClick={() => onAnalyze(video.channelTitle, { channelId: video.channelId })}
                >
                  채널 분석
                </Button>
                <Button
                  className={`rounded-lg border ${
                    trackedIds.has(video.videoId)
                      ? "border-[color:var(--vp-accent)] bg-[var(--vp-accent)] text-white hover:bg-[var(--vp-accent)]"
                      : "border-[var(--vp-border)] bg-transparent text-[var(--vp-muted-text)] hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]"
                  }`}
                  title={trackedIds.has(video.videoId) ? "추적 해제 — 대시보드에서도 관리할 수 있습니다" : "수집기가 12시간마다 조회수를 기록해 순위에서 사라져도 성장 곡선을 이어갑니다"}
                  onClick={() => onTrackVideo(video)}
                >
                  {trackedIds.has(video.videoId) ? (
                    <span className="flex items-center gap-1.5"><BookmarkCheck className="size-4" /> 추적 중</span>
                  ) : (
                    <span className="flex items-center gap-1.5"><Bookmark className="size-4" /> 영상 추적</span>
                  )}
                </Button>
              </div>
            </div>
            {expandedSpark === video.videoId && (
              <div className="border-t border-[var(--vp-border)] bg-[var(--vp-soft)] px-4 py-3">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--vp-muted-text)]">
                  <span>실측 성장 곡선 — CLIPSCOPE 수집 스냅샷 기준 (단일 시점 조회수만 보는 툴은 못 그리는 그래프)</span>
                  {video.momentum && (
                    <span className="font-semibold text-[var(--vp-accent)]">
                      최근 {video.momentum.hours}시간 +{fmtCompact(video.momentum.deltaViews)}회
                    </span>
                  )}
                </div>
                {sparkHistory[video.videoId] ? (
                  <ViewGrowthSparkline history={sparkHistory[video.videoId]} gradientId={`topSpark-${video.videoId}`} />
                ) : (
                  <p className="py-4 text-center text-xs text-[var(--vp-muted-text)]">성장 곡선을 불러오는 중…</p>
                )}
              </div>
            )}
            </div>
          ))}
        {!loading && videos.length > visibleCount && (
          <div className="border-t border-black p-4">
            <button
              type="button"
              className="border-2 border-black bg-white px-5 py-3 text-sm font-semibold hover:bg-black hover:text-white"
              onClick={() => setVisibleCount((current) => current + 100)}
            >
              다음 100개 보기 ({visibleCount}/{videos.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityTab({ favorites, recent, notes, onAnalyze, onOpenExplore }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold">
          <Star className="size-5 text-[var(--vp-accent)]" />
          즐겨찾기 채널
        </h2>
        {!favorites.length && <EmptyState icon={Bookmark} title="즐겨찾기가 없습니다" description="채널 상세에서 즐겨찾기를 누르면 여기에 모입니다." />}
        <div className="border-t border-black">
          {favorites.map((item) => (
            <ActivityRow key={item.channelId} item={item} onAnalyze={onAnalyze} />
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Activity className="size-5 text-[var(--vp-accent)]" />
            최근 분석
          </h2>
          <button className="text-sm font-bold text-[var(--vp-accent)]" onClick={onOpenExplore}>
            분석
          </button>
        </div>
        {!recent.length && <EmptyState icon={Search} title="최근 분석이 없습니다" description="채널을 분석하면 기록과 메모가 저장됩니다." />}
        <div className="border-t border-black">
          {recent.map((item) => (
            <div key={item.channelId}>
              <ActivityRow item={item} onAnalyze={onAnalyze} />
              {notes[item.channelId] && <p className="mb-3 border-l-4 border-black pl-3 text-sm text-[var(--vp-text)]">{notes[item.channelId]}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Metric({ title, value, icon: Icon, tone, hint, sub }) {
  const tones = {
    teal: "text-[var(--vp-accent)]",
    cyan: "text-[var(--vp-accent)]",
    amber: "text-[var(--vp-accent)]",
    rose: "text-[var(--vp-accent)]",
  };
  return (
          <div className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-4 flex items-center justify-between text-sm text-[var(--vp-muted-text)]">
        <span className="flex items-center gap-1">
          {title}
          {hint && (
            <span
              className="group relative inline-flex cursor-help"
              tabIndex={0}
              aria-label={hint}
            >
              <span className="grid size-4 place-items-center rounded-full border border-[var(--vp-border)] text-[10px] leading-none text-[var(--vp-muted-text)]">?</span>
              <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs leading-5 text-[var(--vp-text)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus:opacity-100">
                {hint}
              </span>
            </span>
          )}
        </span>
        <Icon className={`size-5 ${tones[tone] || "text-[var(--vp-accent)]"}`} />
      </div>
      {/* 작업용 판: KPI 숫자는 Anton(brut-num) — 랜딩의 배수 숫자와 같은 활자 (2026-10-10) */}
      <div className="brut-num text-[2.5rem] leading-none text-[var(--vp-text)]">{value}</div>
      {sub && <div className="mt-2 text-xs text-[var(--vp-muted-text)]">{sub}</div>}
    </div>
  );
}

const PROVIDER_LABELS = { google: "구글", kakao: "카카오", naver: "네이버" };
// 결제 내역의 내부 플랜 코드("pro-12m")를 사람이 읽는 라벨("Pro 12개월")로 (2026-10-10 화면별 채점)
function planLabel(planId) {
  const [tier, duration] = String(planId || "").split("-");
  const tierLabel = tier === "pro" ? "Pro" : tier === "starter" ? "Starter" : String(planId || "");
  const months = duration ? duration.replace(/m$/, "") : "";
  return months ? `${tierLabel} ${months}개월` : tierLabel;
}
const ORDER_STATUS_LABELS = { paid: "결제 완료", pending: "결제 대기", cancelled: "취소됨" };

function MyPageTab({ socialUser, isAdminUser, accessPlan, accessInfo, paid = false, previewFree = false, onTogglePreview, onLogout, onLegal }) {
  // 마이페이지 — 계정·이용권·결제 내역을 한 곳에. 로그인 관련 정보의 홈.
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/my-orders")
      .then((response) => (response.ok ? response.json() : { orders: [] }))
      .then((data) => {
        if (!cancelled) setOrders(data.orders || []);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const kindLabel = accessInfo?.kind === "trial" ? "무료 체험" : accessInfo?.kind === "subscription" ? "구독" : accessInfo?.kind ? "이용권" : null;
  const used = accessInfo?.dailyUsed || 0;
  const limit = accessInfo?.dailyLimit || 0;
  const fmtDate = (value) => (value ? new Date(value).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" }) : "-");
  const daysLeft = accessInfo?.expiresAt ? Math.max(0, Math.ceil((new Date(accessInfo.expiresAt) - Date.now()) / 86400000)) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <h2 className="text-sm font-semibold text-[var(--vp-text)]">로그인 계정</h2>
        <div className="mt-3 flex items-center gap-4">
          {socialUser?.avatar ? (
            <img className="size-14 rounded-full object-cover" src={socialUser.avatar} alt="" referrerPolicy="no-referrer" />
          ) : (
            <div className="flex size-14 items-center justify-center rounded-full bg-[var(--vp-soft)]">
              <UserRound className="size-7 text-[var(--vp-muted-text)]" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-bold text-[var(--vp-text)]">{socialUser?.name || "이름 없음"}</span>
              {isAdminUser && <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">운영자</span>}
            </div>
            <div className="mt-0.5 text-sm text-[var(--vp-muted-text)]">
              {socialUser?.email || "이메일 미제공 — 만료 안내 등 이메일 공지를 받을 수 없습니다"}
              {!socialUser?.email && socialUser?.provider === "kakao" && (
                <a className="ml-2 font-bold text-[var(--vp-accent)] hover:underline" href="/api/auth/kakao/start">
                  이메일 제공 동의하기
                </a>
              )}
            </div>
            <div className="mt-0.5 text-xs text-[var(--vp-muted-text)]">
              {PROVIDER_LABELS[socialUser?.provider] || socialUser?.provider} 계정으로 로그인 중
            </div>
          </div>
        </div>
      </section>

      {paid && <MorningBriefToggle variant="card" />}

      {isAdminUser && onTogglePreview && (
        <section className="flex flex-wrap items-center justify-between gap-3 border border-dashed border-black bg-white p-4">
          <div className="text-sm">
            <b>운영자 · 무료 보기 미리보기</b>
            <div className="mt-0.5 text-xs text-[var(--vp-muted-text)]">이용권 없는 계정이 보는 화면으로 바꿔 봅니다. 이 브라우저 세션에만 적용돼요.</div>
          </div>
          <button type="button" className="h-9 border-2 border-black px-4 text-sm font-bold hover:bg-black hover:text-white" onClick={() => onTogglePreview(!previewFree)}>
            {previewFree ? "미리보기 끄기" : "미리보기 켜기"}
          </button>
        </section>
      )}

      <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <h2 className="text-sm font-semibold text-[var(--vp-text)]">이용권</h2>
        {accessInfo?.kind || accessPlan !== "none" ? (
          <div className="mt-3 space-y-2 text-sm text-[var(--vp-text)]">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[var(--vp-accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--vp-accent)]">
                {accessPlan === "pro" ? "Pro" : "Starter"}{kindLabel ? ` · ${kindLabel}` : ""}
              </span>
              <span className="text-xs text-[var(--vp-muted-text)]">{accessPlan === "pro" ? "한국·일본·미국 보드" : "한국 보드"}</span>
            </div>
            {accessInfo?.expiresAt && (
              <div className="text-xs text-[var(--vp-muted-text)]">
                {fmtDate(accessInfo.expiresAt)}까지{daysLeft !== null ? ` (${daysLeft}일 남음)` : ""}
              </div>
            )}
            {limit > 0 && (
              <div className="text-xs text-[var(--vp-muted-text)]">오늘 채널 분석 {used}/{limit}회 사용</div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--vp-muted-text)]">활성 이용권이 없습니다.</p>
        )}
      </section>

      <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <h2 className="text-sm font-semibold text-[var(--vp-text)]">결제 내역</h2>
        {orders === null ? (
          <p className="mt-3 text-sm text-[var(--vp-muted-text)]">불러오는 중…</p>
        ) : orders.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--vp-muted-text)]">결제 내역이 없습니다.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {orders.map((order, index) => (
              <li key={index} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-black py-2 text-sm last:border-b-0">
                <span className="font-semibold text-[var(--vp-text)]">{planLabel(order.planId)}</span>
                <span className="text-right text-xs text-[var(--vp-muted-text)]">{fmtDate(order.paidAt || order.createdAt)}</span>
                <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${order.status === "paid" ? "bg-black text-white" : "bg-[var(--vp-soft)] text-[var(--vp-muted-text)]"}`}>
                  {ORDER_STATUS_LABELS[order.status] || order.status}
                </span>
              </li>
            ))}
          </ul>
        )}
        {Array.isArray(orders) && orders.some((order) => order.status === "pending") && (
          <p className="mt-3 text-xs text-[var(--vp-muted-text)]">결제 대기는 결제창을 열었지만 완료되지 않은 주문이에요. 이용권에는 반영되지 않아요.</p>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <div className="flex gap-4 text-xs text-[var(--vp-muted-text)]">
          <button className="hover:text-[var(--vp-accent)]" onClick={() => onLegal("privacy")}>개인정보처리방침</button>
          <button className="hover:text-[var(--vp-accent)]" onClick={() => onLegal("refund")}>환불정책</button>
          <a className="hover:text-[var(--vp-accent)]" href="mailto:support@clipscope.co">문의·탈퇴 요청</a>
        </div>
        <button
          className="rounded-md border border-[var(--vp-border)] px-4 py-2 text-sm font-semibold text-[var(--vp-text)] transition hover:bg-[var(--vp-hover)]"
          onClick={onLogout}
        >
          로그아웃
        </button>
      </section>
    </div>
  );
}

function MyUsagePanel({ accessPlan, accessInfo }) {
  // 일반 사용자용 이용 현황 — 서버 공용 API 쿼터 대신 본인 플랜·기간·분석 횟수만.
  if (!accessInfo) return null;
  const used = accessInfo.dailyUsed || 0;
  const limit = accessInfo.dailyLimit || 0;
  const percent = limit ? Math.min((used / limit) * 100, 100) : 0;
  const kindLabel = accessInfo.kind === "trial" ? "무료 체험" : accessInfo.kind === "subscription" ? "구독 중" : "이용 중";
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="rounded-md bg-[var(--vp-accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--vp-accent)]">
          {accessPlan === "pro" ? "Pro" : "Starter"} · {kindLabel}
        </span>
        <span className="text-xs text-[var(--vp-muted-text)]">
          {accessPlan === "pro" ? "한국·일본·미국 보드" : "한국 보드"}
        </span>
        {accessInfo.expiresAt && (
          <span className="text-xs text-[var(--vp-muted-text)]">
            {new Date(accessInfo.expiresAt).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" })}까지
          </span>
        )}
      </div>
      {limit > 0 && (
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[var(--vp-muted-text)]">오늘 채널 분석</span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--vp-soft)]">
            <div className="h-full rounded-full bg-[var(--vp-accent)]" style={{ width: `${percent}%` }} />
          </div>
          <span className="text-xs font-bold tabular-nums text-[var(--vp-text)]">{used}/{limit}회</span>
        </div>
      )}
    </section>
  );
}

function QuotaUsagePanel({ usage, onRefresh, accessPlan, accessInfo }) {
  const searchCalls = usage?.searchCalls || 0;
  const standardUnits = usage?.standardUnits || 0;
  const searchLimit = usage?.limits?.searchCalls || 100;
  const standardLimit = usage?.limits?.standardUnits || 10000;
  const searchPercent = Math.min((searchCalls / searchLimit) * 100, 100);
  const standardPercent = Math.min((standardUnits / standardLimit) * 100, 100);
  const highestPercent = Math.max(searchPercent, standardPercent);
  const warningLevel = highestPercent >= 95 ? "danger" : highestPercent >= 80 ? "warning" : "";
  const resetLabel = usage?.resetLabel || "매일 00:00";
  // 운영자 전용 패널인데 대시보드 첫 화면을 통째로 먹었다 → 기본은 한 줄 요약, 게이지 3장은 "자세히"로 (2026-10-10 화면별 채점)
  const [open, setOpen] = useState(false);

  // 초기화까지 남은 시간 카운트다운 (2026-08-15 사용자 제안) — 절대 시각보다
  // "얼마나 기다리면 되나"가 운영자에게 필요한 정보. 분 단위면 충분해서 30초마다 갱신
  const resetAt = usage?.resetAt || "";
  const [remainLabel, setRemainLabel] = useState("");
  useEffect(() => {
    if (!resetAt) {
      setRemainLabel("");
      return;
    }
    function tick() {
      // 서버(UTC)가 타임존 표기 없는 naive ISO를 내려줘서 그대로 파싱하면 브라우저가
      // 로컬(KST)로 해석해 9시간 어긋난다 → 표기가 없으면 UTC(Z)로 못박는다
      const iso = /(?:Z|[+-]\d{2}:?\d{2})$/.test(resetAt) ? resetAt : `${resetAt}Z`;
      const ms = new Date(iso).getTime() - Date.now();
      if (Number.isNaN(ms) || ms <= 0) {
        setRemainLabel("곧 초기화");
        return;
      }
      const hours = Math.floor(ms / 3600000);
      const minutes = Math.floor((ms % 3600000) / 60000);
      const seconds = Math.floor((ms % 60000) / 1000);
      // 초 단위 실시간 카운트다운 (2026-08-30 사용자 요청) — 흘러가는 게 보여야 타이머
      setRemainLabel(
        hours > 0 ? `${hours}시간 ${minutes}분 ${seconds}초` : minutes > 0 ? `${minutes}분 ${seconds}초` : `${seconds}초`,
      );
    }
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [resetAt]);

  return (
    <section className="relative overflow-hidden rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)]">
      {warningLevel && (
        <div
          className={`animate-[quota-pop_220ms_ease-out] border-b px-4 py-3 text-sm ${
            warningLevel === "danger"
              ? "border-black bg-black text-white"
              : "border-[var(--vp-warning-border)] bg-[var(--vp-warning-soft)] text-[var(--vp-warning)]"
          }`}
        >
          <div className="font-semibold">
            {warningLevel === "danger" ? "API 사용량이 거의 소진되었습니다" : "API 사용량이 많이 찼습니다"}
          </div>
          <p className="mt-1 text-xs leading-5 opacity-90">
            오늘 남은 사용량이 적습니다. 새로고침과 채널 분석을 줄여주세요. 사용량은 {resetLabel}에 초기화됩니다.
          </p>
        </div>
      )}
      <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${open ? "border-b border-[var(--vp-border)]" : ""}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="flex items-center gap-2 font-semibold text-[var(--vp-text)]">
            <KeyRound className="size-4" />
            API 사용량 · 운영자
          </span>
          <span className="text-[var(--vp-muted-text)]">
            검색 {searchCalls}/{searchLimit} · 상세 {fmtNumber(standardUnits)}/{fmtNumber(standardLimit)} · 초기화까지 {remainLabel || resetLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="text-xs font-semibold underline underline-offset-4 hover:text-[#FF3D00]" onClick={() => setOpen((current) => !current)}>
            {open ? "접기" : "자세히"}
          </button>
          <Button
            className="h-8 gap-2 rounded-md border border-[var(--vp-border)] bg-transparent px-3 text-xs font-semibold text-[var(--vp-text)] hover:bg-[var(--vp-hover)]"
            onClick={onRefresh}
          >
            <RefreshCw className="size-3.5" />
            갱신
          </Button>
        </div>
      </div>
      {/* 메트릭 카드 3장 (2026-08-15): 템플릿에서 카드 골격만 취함 — 트렌드 화살표(전일 데이터
          없음 = 지어내야 함)와 hover 리프트+cursor-pointer(클릭 안 되는 카드에 클릭 유도)는 버림.
          쿼터의 본질은 잔량이라 프로그레스 바는 유지 */}
      {open && (
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <QuotaStatCard icon={Search} label="검색 사용량" value={searchCalls} limit={searchLimit} percent={searchPercent} hint="태그·국가별 검색 (search.list · 회당 100유닛)" />
        <QuotaStatCard icon={Activity} label="상세 조회" value={standardUnits} limit={standardLimit} percent={standardPercent} hint="영상·채널 정보 표준 호출 (회당 1유닛)" />
        {/* 게이지 카드 2장과 리듬을 맞춘다 — 라벨 위, 본문(타이머) 세로·가로 중앙, 힌트 아래 */}
        <div className="flex flex-col rounded-lg border border-[var(--vp-border)] bg-[var(--vp-soft)] p-4">
          <span className="text-xs font-semibold text-[var(--vp-muted-text)]">초기화까지</span>
          <div className="flex flex-1 items-center justify-center py-6">
            <div className="text-2xl font-extrabold tabular-nums tracking-[-0.02em] text-[var(--vp-text)]">
              {remainLabel || "—"}
            </div>
          </div>
          <div className="text-center text-[11px] text-[var(--vp-muted-text)]">{resetLabel} · 서버 자정 기준 집계 초기화</div>
        </div>
      </div>
      )}
      {accessInfo && accessInfo.kind === "dev" && (
        <div className="border-t border-[var(--vp-warning-border)] bg-[var(--vp-warning-soft)] px-4 py-2 text-xs font-semibold text-[var(--vp-warning)]">
          DEV MODE · 액세스 코드 없이 전체 기능 사용 중 (plan={accessPlan})
        </div>
      )}
      {accessInfo && (accessInfo.kind === "subscription" || accessInfo.dailyLimit) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--vp-border)] px-4 py-3 text-xs text-[var(--vp-muted-text)]">
          <span>
            {accessPlan === "pro" ? "한국·일본·미국" : "한국"} · {accessInfo.kind === "subscription" ? "구독" : "영구 라이선스"}
          </span>
          {accessInfo.kind === "subscription" && accessInfo.expiresAt && (
            <span>
              다음 결제일 {new Date(accessInfo.expiresAt).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" })}
            </span>
          )}
          {accessInfo.dailyLimit ? (
            <span>
              오늘 채널 분석 {accessInfo.dailyUsed}/{accessInfo.dailyLimit}회
            </span>
          ) : null}
        </div>
      )}
    </section>
  );
}

function QuotaStatCard({ icon: Icon, label, value, limit, percent, hint }) {
  const safePercent = Math.max(0, Math.min(Number(percent || 0), 100));
  // 80%+ 경고색은 의미색이라 흑백 브랜드와 무관하게 유지. 평상시엔 액센트(흑/백)
  const tone = safePercent >= 95 ? "#ef4444" : safePercent >= 80 ? "#fbbf24" : "var(--vp-accent)";

  return (
    <div className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-soft)] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--vp-muted-text)]">{label}</span>
        {Icon && <Icon className="size-4 shrink-0 text-[var(--vp-muted-text)]" strokeWidth={1.5} aria-hidden="true" />}
      </div>
      {/* 진행 바 → 노치 게이지 (2026-08-30). 사용률이 낮을 때 비어 보이는 건 '여유 많음' 정보 */}
      <div className="flex justify-center">
        <Gauge value={safePercent} activeColor={tone} centerValue={fmtNumber(value)} defaultLabel={`/ ${fmtNumber(limit)}`} size={140} />
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--vp-muted-text)]">
        <span className="truncate">{hint}</span>
        <span className="shrink-0 font-semibold tabular-nums">{safePercent.toFixed(1)}%</span>
      </div>
    </div>
  );
}

function DiscoveryCard({ item, rank, onAnalyze }) {
  const isAnalysis = Boolean(item.scores);
  const imageUrl = item.thumbnail || item.channelThumbnail || item.channel?.thumbnail || item.snippet?.thumbnails?.default?.url;
  const title = item.title || item.channelTitle;
  const fallbackInitial = (title || "V").trim().slice(0, 1).toUpperCase();
  const score = isAnalysis ? item.scores.gemScore : item.opportunity?.score || 0;
  const grade = isAnalysis ? item.scores.grade : item.opportunity?.grade || "";
  const isTop = rank === 1;
  return (
    <div
      className={`group relative flex h-full flex-col overflow-hidden rounded-xl border p-5 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] ${
        isTop
          ? "border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)]"
          : "border-[var(--vp-border)] bg-[var(--vp-panel)] hover:border-[color:var(--vp-accent)]"
      }`}
      style={isTop ? { boxShadow: "0 20px 44px -28px var(--vp-accent-soft)" } : undefined}
    >
      {/* 배경 순위 숫자 — 장식용이라 스크린리더에선 숨긴다. 잘라내기 없이 온전히 보이게 카드 안에 앉힌다 */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-4 top-3 select-none text-5xl font-black leading-none tracking-tighter text-[var(--vp-text)] opacity-[0.07] transition-opacity duration-200 group-hover:opacity-[0.14]"
      >
        {rank}
      </span>

      <div className="mb-4 flex items-center gap-3 pr-10">
        {imageUrl ? (
          <img className="size-11 shrink-0 rounded-lg border border-[var(--vp-border)] object-cover" src={imageUrl} alt="" />
        ) : (
          <div className="grid size-11 shrink-0 place-items-center rounded-lg border border-[var(--vp-border)] bg-[var(--vp-soft)] text-sm font-semibold text-[var(--vp-muted-text)]">
            {fallbackInitial}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--vp-text)]">{title}</h3>
          {!isAnalysis && item.channelTitle && (
            <div className="mt-0.5 truncate text-xs text-[var(--vp-muted-text)]">{item.channelTitle}</div>
          )}
        </div>
      </div>

      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-xs font-semibold text-[var(--vp-muted-text)]">기회 점수</span>
        <span className="text-sm font-bold tabular-nums text-[var(--vp-accent)]">
          {score}점{grade && <span className="ml-1 text-xs font-bold opacity-80">{grade}</span>}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--vp-soft)]">
        <div
          className="h-full rounded-full bg-[var(--vp-accent)] transition-[width] duration-300"
          style={{ width: `${Math.max(4, Math.min(100, Number(score) || 0))}%` }}
        />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[var(--vp-muted-text)] tabular-nums">
        {isAnalysis ? (
          <>조회/구독 <b className="font-semibold text-[var(--vp-text)]">{item.scores.viewSubRatio}%</b></>
        ) : (
          <>
            조회 <b className="font-semibold text-[var(--vp-text)]">{fmtCompact(item.viewCount)}회</b>
            {item.momentum?.viewsPerHour > 0 && <> · 시간당 +{fmtCompact(item.momentum.viewsPerHour)}</>}
            {item.estimatedRevenue?.mid > 0 && <> · 30일 예상 {fmtManWon(item.estimatedRevenue.mid)}</>}
          </>
        )}
      </p>

      <button
        className="mt-auto flex items-center gap-1 pt-4 text-sm font-bold text-[var(--vp-accent)] transition-colors hover:text-[var(--vp-text)]"
        onClick={() => onAnalyze(title, { channelId: item.channelId })}
      >
        상세 분석
        <ChevronRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}

function ScoreBar({ label, value, suffix = "", display }) {
  const safeValue = Math.max(0, Math.min(100, Number(value || 0)));
  return (
    <div className="mb-5 last:mb-0">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-bold text-[var(--vp-text)]">{label}</span>
        <span className="text-[var(--vp-accent)]">{display || `${safeValue.toFixed(suffix ? 1 : 0)}${suffix}`}</span>
      </div>
      <div className="h-2.5 border border-black bg-white">
        <div className="h-full bg-black" style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}

// 니치 포화도: 수요(평균 조회수)와 공급(경쟁 영상 수)을 니치 간 중앙값 기준으로 4분면 분류.
const OCEAN_LABELS = {
  blue: { label: "블루오션", desc: "수요는 높은데 경쟁 영상이 적음 — 진입 기회", cls: "bg-[var(--vp-info-soft)] text-[var(--vp-info)]" },
  red: { label: "레드오션", desc: "수요도 경쟁도 높음 — 차별화 필요", cls: "bg-[var(--vp-negative-soft)] text-[var(--vp-negative)]" },
  oversupplied: { label: "공급과잉", desc: "수요 대비 영상이 너무 많음 — 피할 것", cls: "bg-[var(--vp-soft)] text-[var(--vp-muted-text)]" },
  quiet: { label: "미개척", desc: "수요·공급 모두 낮음 — 검증 필요", cls: "bg-neutral-500/15 text-[var(--vp-muted-text)]" },
};

// 가속 레이더: 증가 속도 자체가 빨라지는(2차 미분 양수) 영상만 골라 보여준다.
// 조회수 순위가 낮아도 "지금 막 터지기 시작한" 소재를 조기에 잡는 것이 목적.
function AcceleratingStrip({ videos }) {
  const accelerating = (videos || [])
    .filter((video) => video.momentum?.accelerating)
    .sort((a, b) => (b.momentum.accelerationPerHour || 0) - (a.momentum.accelerationPerHour || 0))
    .slice(0, 6);
  if (accelerating.length === 0) return null;
  return (
    <section className="overflow-hidden rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-panel)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] bg-[var(--vp-accent-soft)] px-5 py-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--vp-text)]">
          <Zap className="size-4 text-[var(--vp-accent)]" />
          지금 올라타면 되는 영상
          <span className="rounded-md bg-[var(--vp-accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--vp-accent)]">증가 속도가 빨라지는 중</span>
        </h3>
        <span className="text-xs text-[var(--vp-muted-text)]">스냅샷 3개 이상 실측 · 순위보다 빠른 신호</span>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {accelerating.map((video) => (
          <a
            key={video.videoId}
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="group flex gap-3 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] p-2 transition hover:border-[color:var(--vp-accent)]"
          >
            <img className="aspect-video w-24 shrink-0 rounded-md object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
            <div className="min-w-0">
              <div className="line-clamp-2 text-xs font-bold text-[var(--vp-text)] group-hover:text-[var(--vp-accent)]">{video.title}</div>
              <div className="mt-1 text-[11px] text-[var(--vp-muted-text)]">
                {video.channelTitle} · {fmtCompact(video.viewCount)}회
              </div>
              <div className="mt-1 text-[11px] font-bold text-[var(--vp-accent)]">
                시간당 +{fmtCompact(video.momentum.recentViewsPerHour)} (가속 +{fmtCompact(video.momentum.accelerationPerHour)}/h)
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

const VIEW_TREND_MODES = [
  { key: "daily", label: "날짜별" },
  { key: "videos", label: "영상별" },
];

function ViewTrendChart({ videos }) {
  const [mode, setMode] = useState("daily");
  const points = [...(videos || [])]
    .filter((video) => video.publishedAt && Number.isFinite(video.viewCount))
    .sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt))
    .map((video) => ({ ...video, dateLabel: fmtDate(video.publishedAt) }));

  if (points.length < 2) return null;

  // 날짜별 모드: 같은 날 올라온 영상들의 누적 조회수 합. Map이 삽입 순서를 보존하므로
  // 게시일 오름차순 정렬이 그대로 X축 순서가 된다.
  const dailyMap = new Map();
  for (const video of points) {
    const entry = dailyMap.get(video.dateLabel) || { dateLabel: video.dateLabel, viewCount: 0, videoCount: 0, shortsCount: 0 };
    entry.viewCount += video.viewCount;
    entry.videoCount += 1;
    if (video.isShorts) entry.shortsCount += 1;
    dailyMap.set(video.dateLabel, entry);
  }
  const dailyPoints = [...dailyMap.values()];

  const activePoints = mode === "daily" ? dailyPoints : points;
  const viewValues = activePoints.map((point) => point.viewCount);
  const minViews = Math.min(...viewValues);
  const maxViews = Math.max(...viewValues, 1);

  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-[var(--vp-text)]">최근 영상 조회수 추이</h3>
          <div className="flex rounded-lg border border-[var(--vp-border)] p-0.5">
            {VIEW_TREND_MODES.map((m) => (
              <button
                key={m.key}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  m.key === mode
                    ? "bg-black text-white"
                    : "text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                }`}
                onClick={() => setMode(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <span className="text-xs text-[var(--vp-muted-text)]">
          최저 <span className="font-semibold text-[var(--vp-text)]">{fmtCompact(minViews)}</span>
          {" · "}최고 <span className="font-semibold text-[var(--vp-accent)]">{fmtCompact(maxViews)}</span>
        </span>
      </div>
      {mode === "daily" ? (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={dailyPoints} margin={{ top: 22, right: 14, left: 14, bottom: 4 }}>
            <defs>
              <linearGradient id="vtDailyGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--vp-accent)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--vp-accent)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--vp-border)" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fill: "var(--vp-muted-text)", fontSize: 11 }}
              axisLine={{ stroke: "var(--vp-border)" }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "var(--vp-muted-text)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => fmtCompact(value)}
              width={44}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<DailyViewTrendTooltip />} cursor={{ stroke: "var(--vp-border)" }} />
            <Area
              type="monotone"
              dataKey="viewCount"
              stroke="var(--vp-accent)"
              strokeWidth={2}
              fill="transparent"
              dot={{ r: 2.5, fill: "var(--vp-accent)", strokeWidth: 0 }}
              activeDot={{ r: 5, fill: "#FF3D00", stroke: "#fff", strokeWidth: 2 }}
            >
              {dailyPoints.length <= 16 && (
                <LabelList
                  dataKey="viewCount"
                  position="top"
                  offset={10}
                  formatter={(value) => fmtCompact(value)}
                  style={{ fill: "var(--vp-text)", fontSize: 11, fontWeight: 600 }}
                />
              )}
            </Area>
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={points} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--vp-border)" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fill: "var(--vp-muted-text)", fontSize: 11 }}
              axisLine={{ stroke: "var(--vp-border)" }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "var(--vp-muted-text)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => fmtCompact(value)}
              width={44}
            />
            <Tooltip content={<ViewTrendTooltip />} cursor={{ fill: "var(--vp-hover)" }} />
            <Bar dataKey="viewCount" radius={[3, 3, 0, 0]} maxBarSize={28}>
              {points.map((video) => (
                <Cell key={video.videoId} fill={video.isShorts ? "var(--vp-accent)" : "var(--vp-muted-text)"} fillOpacity={video.isShorts ? 1 : 0.5} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
      {mode === "daily" ? (
        <p className="mt-3 rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] px-3 py-2 text-xs leading-5 text-[var(--vp-muted-text)]">
          날짜별 조회수는 해당 날짜에 업로드된 영상들의 <span className="font-semibold text-[var(--vp-text)]">현재까지 누적 조회수 합</span>입니다.
          최근 날짜인데 수치가 높다면 지금 알고리즘을 타고 있다는 신호예요.
        </p>
      ) : (
        <div className="mt-2 flex items-center justify-end gap-3 text-xs text-[var(--vp-muted-text)]">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-sm bg-[var(--vp-accent)]" />
            쇼츠
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-sm bg-[var(--vp-muted-text)] opacity-50" />
            일반 영상
          </span>
        </div>
      )}
    </section>
  );
}

function DailyViewTrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs shadow-sm">
      <div className="font-semibold text-[var(--vp-text)]">{point.dateLabel}</div>
      <div className="mt-1 text-[var(--vp-muted-text)]">
        누적 {fmtCompact(point.viewCount)}회 · 영상 {point.videoCount}개
        {point.shortsCount > 0 && <> (쇼츠 {point.shortsCount})</>}
      </div>
    </div>
  );
}

// "이 채널 따라하기" 원페이지 전략: 업로드 주기·길이·최적 슬롯·제목 공식을 실행 지시문으로.
function ReplicationStrategySection({ data, timing, channelTitle, channelId }) {
  // 제목 채점기 — 초안을 서버 실측 레버에 대고 판정 (LLM 없음, 정규식 채점)
  const [draft, setDraft] = useState("");
  const [scoring, setScoring] = useState(false);
  const [score, setScore] = useState(null);
  const [scoreError, setScoreError] = useState("");
  if (!data) return null;
  const levers = data.titleLevers;
  const plusLevers = (levers?.elements || []).filter((e) => e.verdict === "plus");
  const minusLevers = (levers?.elements || []).filter((e) => e.verdict === "minus");

  async function scoreDraft() {
    if (!draft.trim() || scoring) return;
    setScoring(true);
    setScoreError("");
    setScore(null);
    try {
      const response = await fetch("/api/title-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId, title: draft.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "채점에 실패했습니다.");
      setScore(payload);
    } catch (error) {
      setScoreError(error.message);
    } finally {
      setScoring(false);
    }
  }
  const recipe = [];
  recipe.push({
    label: "업로드 페이스",
    value: `주 ${data.uploadsPerWeek}회${data.shortsPerWeek > 0 ? ` (쇼츠 ${data.shortsPerWeek}회)` : ""}`,
  });
  if (data.avgShortsDurationSec) {
    recipe.push({ label: "쇼츠 길이", value: `평균 ${data.avgShortsDurationSec}초` });
  }
  if (timing?.bestWeekday && timing?.bestHourBlock) {
    recipe.push({ label: "업로드 슬롯", value: `${timing.bestWeekday.label}요일 ${timing.bestHourBlock.label}` });
  }
  recipe.push({
    label: "히트 제목 길이",
    value: `${data.titlePatterns.hit.avgLen}자 (전체 평균 ${data.titlePatterns.rest.avgLen}자)`,
  });
  if (data.hitKeywords?.length) {
    recipe.push({ label: "히트 소재 키워드", value: data.hitKeywords.join(" · ") });
  }

  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-[var(--vp-text)]">
          <Gem className="size-5 text-[var(--vp-accent)]" />
          이 채널 따라하기
        </h3>
        <span className="text-xs text-[var(--vp-muted-text)]">히트 영상 {data.hitSampleCount}개 vs 나머지 실측 비교</span>
      </div>
      <p className="mb-4 text-sm text-[var(--vp-muted-text)]">
        {channelTitle}의 최근 업로드에서 계량화한 복제 레시피입니다.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {recipe.map((item) => (
          <div key={item.label} className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] px-4 py-3">
            <div className="text-xs font-semibold text-[var(--vp-muted-text)]">{item.label}</div>
            <div className="mt-1 font-bold text-[var(--vp-text)]">{item.value}</div>
          </div>
        ))}
      </div>
      {!levers && data.titleTips.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-sm font-semibold text-[var(--vp-text)]">이 채널에서 터진 제목 공식</div>
          {data.titleTips.map((tip, index) => (
            <div key={index} className="rounded-md border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] px-4 py-2.5 text-sm leading-6 text-[var(--vp-text)]">
              {tip}
            </div>
          ))}
        </div>
      )}

      {levers && (
        <div className="mt-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-[var(--vp-text)]">제목 레버 — 이 채널에서 실측된 승·패 요소</div>
            <span className="text-xs text-[var(--vp-muted-text)]">
              영상 {levers.sampleCount}개 · 그 시점 채널 평범(앞뒤 6개 중앙값)=1.0배 기준
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] p-3">
              <div className="mb-2 text-xs font-bold text-[var(--vp-text)]">쓸 요소 (히트와 같이 나타남)</div>
              {plusLevers.length === 0 && (
                <div className="text-xs text-[var(--vp-muted-text)]">유의미하게 앞선 요소가 없습니다.</div>
              )}
              {plusLevers.map((lever) => (
                <div key={lever.key} className="flex items-center justify-between gap-2 py-1 text-sm">
                  <span className="text-[var(--vp-text)]">{lever.label}</span>
                  <span className="shrink-0 font-bold tabular-nums text-[var(--vp-accent)]">
                    {lever.median}배 <span className="text-xs font-normal text-[var(--vp-muted-text)]">(미포함 {lever.restMedian}배 · n={lever.n})</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] p-3">
              <div className="mb-2 text-xs font-bold text-[var(--vp-text)]">버릴 요소 (부진과 같이 나타남)</div>
              {minusLevers.length === 0 && (
                <div className="text-xs text-[var(--vp-muted-text)]">유의미하게 밑도는 요소가 없습니다.</div>
              )}
              {minusLevers.map((lever) => (
                <div key={lever.key} className="flex items-center justify-between gap-2 py-1 text-sm">
                  <span className="text-[var(--vp-text)]">{lever.label}</span>
                  <span className="shrink-0 font-bold tabular-nums text-[var(--vp-muted-text)]">
                    {lever.median}배 <span className="text-xs font-normal">(미포함 {lever.restMedian}배 · n={lever.n})</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--vp-muted-text)]">
            상관 관계이지 인과가 아닙니다 — 요소를 넣는 것보다 히트작이 그 요소를 어디에 붙였는지가 중요합니다. n이 8 미만인 요소는 판정하지 않습니다.
          </p>

          <div className="mt-4 rounded-md border border-[var(--vp-border)] bg-[var(--vp-soft)] p-3">
            <div className="mb-2 text-sm font-semibold text-[var(--vp-text)]">제목 채점기</div>
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && scoreDraft()}
                placeholder="제목 초안을 입력하면 이 채널의 실측 레버로 채점합니다"
                className="min-w-0 flex-1 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-sm text-[var(--vp-text)] vp-focus-ring outline-none placeholder:text-[var(--vp-muted-text)] focus:border-[color:var(--vp-accent)]"
              />
              <button
                type="button"
                onClick={scoreDraft}
                disabled={scoring || !draft.trim()}
                className="shrink-0 rounded-md bg-[var(--vp-accent)] px-4 py-2 text-sm font-bold text-[var(--vp-bg)] transition disabled:opacity-40"
              >
                {scoring ? "채점 중…" : "채점"}
              </button>
            </div>
            {scoreError && <div className="mt-2 text-xs text-[var(--vp-negative)]">{scoreError}</div>}
            {score && (
              <div className="mt-3 space-y-1.5 text-sm">
                {score.matches.filter((m) => m.verdict === "plus").map((m) => (
                  <div key={m.key} className="text-[var(--vp-text)]">✓ <b>{m.label}</b> — 이 채널 검증 레버 ({m.median}배)</div>
                ))}
                {score.matches.filter((m) => m.verdict === "minus").map((m) => (
                  <div key={m.key} className="text-[var(--vp-muted-text)]">⚠ <b>{m.label}</b> — 이 채널에선 부진과 동행 ({m.median}배)</div>
                ))}
                {score.matches.filter((m) => m.verdict !== "plus" && m.verdict !== "minus").map((m) => (
                  <div key={m.key} className="text-[var(--vp-muted-text)]">· {m.label} — 중립/판정 보류</div>
                ))}
                {score.matches.length === 0 && (
                  <div className="text-[var(--vp-muted-text)]">감지된 레버가 없습니다 — 구체 사건·숫자·검증 요소를 실어보세요.</div>
                )}
                {score.missingPlus.length > 0 && (
                  <div className="pt-1 text-xs text-[var(--vp-muted-text)]">
                    아직 안 실은 검증 레버: {score.missingPlus.map((m) => `${m.label}(${m.median}배)`).join(" · ")}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function AnalysisDeltaBanner({ history }) {
  // 지난 스냅샷 대비 변화 — 같은 채널을 다시 분석할 이유를 만든다. 자체 기록 데이터라 API 0회.
  const points = (history || []).filter((point) => Number.isFinite(point.subscriberCount));
  if (points.length < 2) return null;
  const prev = points[points.length - 2];
  const last = points[points.length - 1];
  const deltaSubs = last.subscriberCount - prev.subscriberCount;
  const deltaAvgPct =
    prev.avgViews > 0 && last.avgViews > 0 ? Math.round(((last.avgViews - prev.avgViews) / prev.avgViews) * 100) : null;
  if (!deltaSubs && !deltaAvgPct) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] px-4 py-2.5 text-sm">
      <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--vp-muted-text)]">
        <Activity className="size-3.5 text-[var(--vp-accent)]" />
        지난 스냅샷({prev.date}) 대비
      </span>
      {deltaSubs !== 0 && (
        <span className={`font-bold ${deltaSubs > 0 ? "text-[var(--vp-accent)]" : "text-[var(--vp-negative)]"}`}>
          구독자 {deltaSubs > 0 ? "+" : ""}{fmtCompact(deltaSubs)}명
        </span>
      )}
      {deltaAvgPct !== null && deltaAvgPct !== 0 && (
        <span className={`font-bold ${deltaAvgPct > 0 ? "text-[var(--vp-accent)]" : "text-[var(--vp-negative)]"}`}>
          평균 조회 {deltaAvgPct > 0 ? "+" : ""}{deltaAvgPct}%
        </span>
      )}
      <span className="text-xs text-[var(--vp-muted-text)]">CLIPSCOPE 자체 기록 기준</span>
    </div>
  );
}

function MonthlyRevenueSection({ data }) {
  if (!data?.months?.length) return null;
  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-lg font-semibold text-[var(--vp-text)]">
          예상 쇼츠 수익
          <span className="group relative inline-flex cursor-help" tabIndex={0}>
            <span className="grid size-4 place-items-center rounded-full border border-[var(--vp-border)] text-[10px] font-normal leading-none text-[var(--vp-muted-text)]">?</span>
            <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 w-64 -translate-x-1/2 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs font-normal leading-5 text-[var(--vp-text)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus:opacity-100">
              해당 월에 업로드된 쇼츠의 누적 조회수 × RPM으로 계산합니다. {REVENUE_BASIS_NOTE} 표시 금액은 평균(RPM {data.rpmWon?.mid ?? 50}) 기준입니다.
            </span>
          </span>
        </h3>
        <span className="text-xs text-[var(--vp-muted-text)]">업로드 월 기준 · 쇼츠만 집계</span>
      </div>

      <div className="rounded-lg border border-[color:var(--vp-accent)] bg-[var(--vp-accent-soft)] p-4">
        <div className="text-xs font-semibold text-[var(--vp-muted-text)]">월 평균 예상 수익</div>
        <div className="mt-1 text-3xl font-semibold tracking-[-0.02em] text-[var(--vp-accent)]">{fmtWon(data.monthlyAvg)}</div>
        {data.monthlyAvg > 0 && (
          <div className="mt-1 text-xs text-[var(--vp-muted-text)]">보수적~낙관 범위 {midToRange(data.monthlyAvg)} · 니치별 편차 큼</div>
        )}
        {data.completeMonthCount === 0 && (
          <div className="mt-1 text-xs text-[var(--vp-muted-text)]">아직 완전한 한 달 치 데이터가 없어 집계 중인 기간 기준입니다.</div>
        )}
      </div>

      <div className="mt-2">
        {data.months.map((m, index) => (
          <div key={m.month} className="flex items-center justify-between gap-3 border-b border-[var(--vp-border)] py-3.5 last:border-b-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold text-[var(--vp-text)]">{m.month}</span>
              <span className="text-xs text-[var(--vp-muted-text)]">{m.videoCount}개 영상 · 조회수 {fmtCompact(m.totalViews)}</span>
              {m.partial && (
                <span className="rounded-full border border-[var(--vp-border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--vp-muted-text)]">
                  {index === 0 ? "집계 중" : "일부 기간"}
                </span>
              )}
            </div>
            <span className="shrink-0 font-bold text-[var(--vp-accent)]">{fmtWon(m.revenueMid)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function HitVideosSection({ data }) {
  if (!data?.videos?.length) return null;
  const { traits } = data;
  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-[var(--vp-text)]">이 채널의 히트 공식</h3>
        <span className="text-xs text-[var(--vp-muted-text)]">
          채널 중앙값({fmtCompact(data.channelMedianViews)}회) 대비 3배 이상 터진 영상 {data.hitCount}개
        </span>
      </div>
      <p className="mb-4 text-sm text-[var(--vp-muted-text)]">
        히트 영상의 공통점:
        {traits.shortsShare >= 50 ? " 쇼츠 중심" : " 일반 영상 중심"}({traits.shortsShare}%)
        {" · "}평균 길이 {fmtDuration(traits.avgDurationSec)}
        {traits.bestUploadBlock && <> · 주로 {traits.bestUploadBlock} 업로드</>}
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        {data.videos.map((video) => (
          <a
            key={video.videoId}
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="group overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-soft)] transition hover:border-[color:var(--vp-accent)]"
          >
            <div className="relative">
              <img className="aspect-video w-full object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
              <span className="absolute left-1.5 top-1.5 rounded-md bg-[var(--vp-accent)] px-2 py-0.5 text-xs font-bold text-[var(--vp-on-accent)]">
                평균의 {video.multiplier}배
              </span>
              <span className="absolute bottom-1 right-1 rounded-md bg-black/80 px-1.5 py-0.5 text-xs text-white">{video.durationStr}</span>
            </div>
            <div className="p-3">
              <div className="line-clamp-2 text-sm font-bold text-[var(--vp-text)] group-hover:text-[var(--vp-accent)]">{video.title}</div>
              <div className="mt-1.5 text-xs text-[var(--vp-muted-text)]">조회 {fmtCompact(video.viewCount)} · {fmtDate(video.publishedAt)}</div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function UploadTimingSection({ data }) {
  if (!data) return null;
  const charts = [
    { title: "요일별 평균 조회수", items: data.weekdays, best: data.bestWeekday },
    { title: "시간대별 평균 조회수 (KST)", items: data.hourBlocks, best: data.bestHourBlock },
  ];
  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-[var(--vp-text)]">업로드 타이밍 분석</h3>
        <span className="text-xs text-[var(--vp-muted-text)]">최근 영상 {data.sampleCount}개 기준</span>
      </div>
      {data.bestWeekday && data.bestHourBlock && (
        <p className="mb-4 text-sm text-[var(--vp-muted-text)]">
          이 채널은 <span className="font-semibold text-[var(--vp-accent)]">{data.bestWeekday.label}요일 {data.bestHourBlock.label}</span> 업로드가 가장 잘 터졌습니다.
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        {charts.map(({ title, items, best }) => (
          <div key={title}>
            <div className="mb-2 text-xs font-semibold text-[var(--vp-muted-text)]">{title}</div>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={items} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
                <XAxis dataKey="label" tick={{ fill: "var(--vp-muted-text)", fontSize: 12 }} axisLine={{ stroke: "var(--vp-border)" }} tickLine={false} interval={0} />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: "var(--vp-hover)" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs shadow-sm">
                        <div className="font-semibold text-[var(--vp-text)]">{item.label}</div>
                        <div className="mt-1 text-[var(--vp-muted-text)]">평균 {fmtCompact(item.avgViews)}회 · 영상 {item.count}개</div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="avgViews" radius={[3, 3, 0, 0]} maxBarSize={26}>
                  {items.map((item) => (
                    <Cell key={item.label} fill="var(--vp-accent)" fillOpacity={best && item.label === best.label ? 1 : 0.35} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>
    </section>
  );
}

function CommentInsightsSection({ data }) {
  if (!data || (!data.keywords?.length && !data.topComments?.length)) return null;
  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-[var(--vp-text)]">시청자 반응 마이닝</h3>
        <span className="text-xs text-[var(--vp-muted-text)]">히트 영상 {data.analyzedVideos}개의 댓글 {data.commentCount}개 분석</span>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {data.keywords?.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-semibold text-[var(--vp-muted-text)]">자주 나오는 키워드</div>
            <div className="flex flex-wrap gap-2">
              {data.keywords.map((keyword) => (
                <span key={keyword.word} className="rounded-full bg-[var(--vp-accent-soft)] px-3 py-1 text-sm font-semibold text-[var(--vp-accent)]">
                  {keyword.word} <span className="opacity-60">{keyword.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
        {data.topComments?.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-semibold text-[var(--vp-muted-text)]">베스트 댓글</div>
            <div className="space-y-2">
              {data.topComments.map((comment, index) => (
                <div key={index} className="rounded-md bg-[var(--vp-soft)] px-3 py-2 text-sm text-[var(--vp-text)]">
                  <span className="line-clamp-2">{comment.text}</span>
                  <span className="mt-1 block text-xs text-[var(--vp-muted-text)]">좋아요 {fmtCompact(comment.likeCount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="mt-3 text-right text-xs text-[var(--vp-muted-text)]">시청자가 실제로 원하는 것에서 다음 콘텐츠 아이디어를 얻으세요.</p>
    </section>
  );
}

const GROWTH_METRICS = [
  { key: "subscriberCount", label: "구독자", unit: "명" },
  { key: "avgViews", label: "평균 조회수", unit: "회" },
];

function SubscriberTrendChart({ history }) {
  const [metricKey, setMetricKey] = useState("subscriberCount");
  const metric = GROWTH_METRICS.find((m) => m.key === metricKey);
  const points = (history || []).filter((point) => Number.isFinite(point.subscriberCount));
  if (points.length === 0) return null;

  // YouTube API는 과거 구독자/평균조회수 추이를 제공하지 않아, 분석할 때마다 자체 스냅샷을 쌓는다.
  if (points.length < 2) {
    return (
      <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
        <h3 className="text-lg font-semibold text-[var(--vp-text)]">채널 성장 추이</h3>
        <p className="mt-2 text-sm leading-6 text-[var(--vp-muted-text)]">
          {points[0].date}에 첫 스냅샷(구독자 {fmtCompact(points[0].subscriberCount)}명
          {points[0].avgViews > 0 && <> · 평균 조회수 {fmtCompact(points[0].avgViews)}회</>})을 기록했습니다.
          다른 날 다시 분석하면 이 채널의 구독자·평균 조회수 변화 그래프가 여기에 쌓입니다 —
          YouTube가 제공하지 않는 데이터를 CLIPSCOPE가 직접 기록합니다.
        </p>
      </section>
    );
  }

  // 평균 조회수는 컬럼 추가 이전 스냅샷에 0으로 남아 있을 수 있어 0인 지점은 뺀다.
  const chartPoints = metricKey === "avgViews" ? points.filter((point) => point.avgViews > 0) : points;
  const hasEnough = chartPoints.length >= 2;
  const first = hasEnough ? chartPoints[0][metricKey] : 0;
  const last = hasEnough ? chartPoints[chartPoints.length - 1][metricKey] : 0;
  const delta = last - first;

  return (
    <section className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-[var(--vp-text)]">채널 성장 추이</h3>
          <div className="flex rounded-lg border border-[var(--vp-border)] p-0.5">
            {GROWTH_METRICS.map((m) => (
              <button
                key={m.key}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  m.key === metricKey
                    ? "bg-black text-white"
                    : "text-[var(--vp-muted-text)] hover:text-[var(--vp-text)]"
                }`}
                onClick={() => setMetricKey(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        {hasEnough && (
          <span className={`text-xs font-semibold ${delta >= 0 ? "text-[var(--vp-accent)]" : "text-[var(--vp-negative)]"}`}>
            {chartPoints[0].date} 이후 {delta >= 0 ? "+" : ""}{fmtCompact(delta)}{metric.unit}
          </span>
        )}
      </div>
      {hasEnough ? (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chartPoints} margin={{ top: 22, right: 14, left: 14, bottom: 4 }}>
            <defs>
              <linearGradient id="stGrowthGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--vp-accent)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--vp-accent)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--vp-border)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "var(--vp-muted-text)", fontSize: 11 }}
              axisLine={{ stroke: "var(--vp-border)" }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "var(--vp-muted-text)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => fmtCompact(value)}
              width={44}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<SubscriberTrendTooltip />} cursor={{ stroke: "var(--vp-border)" }} />
            <Area
              type="monotone"
              dataKey={metricKey}
              stroke="var(--vp-accent)"
              strokeWidth={2}
              fill="transparent"
              dot={{ r: 2.5, fill: "var(--vp-accent)", strokeWidth: 0 }}
              activeDot={{ r: 5, fill: "#FF3D00", stroke: "#fff", strokeWidth: 2 }}
            >
              {chartPoints.length <= 16 && (
                <LabelList
                  dataKey={metricKey}
                  position="top"
                  offset={10}
                  formatter={(value) => fmtCompact(value)}
                  style={{ fill: "var(--vp-text)", fontSize: 11, fontWeight: 600 }}
                />
              )}
            </Area>
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <p className="py-8 text-center text-sm text-[var(--vp-muted-text)]">
          평균 조회수 스냅샷이 아직 부족합니다. 다른 날 다시 분석하면 그래프가 표시됩니다.
        </p>
      )}
      <p className="mt-2 text-right text-xs text-[var(--vp-muted-text)]">분석할 때마다 자동으로 기록되는 CLIPSCOPE 자체 데이터입니다.</p>
    </section>
  );
}

function SubscriberTrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs shadow-sm">
      <div className="font-semibold text-[var(--vp-text)]">{point.date}</div>
      <div className="mt-1 text-[var(--vp-muted-text)]">
        구독자 {fmtCompact(point.subscriberCount)}명
        {point.avgViews > 0 && <> · 평균 조회수 {fmtCompact(point.avgViews)}회</>}
        {" · "}총 조회수 {fmtCompact(point.viewCount)}
      </div>
    </div>
  );
}

function ViewTrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const video = payload[0].payload;
  return (
    <div className="max-w-64 rounded-md border border-[var(--vp-border)] bg-[var(--vp-panel)] px-3 py-2 text-xs shadow-sm">
      <div className="line-clamp-2 font-semibold text-[var(--vp-text)]">{video.title}</div>
      <div className="mt-1 text-[var(--vp-muted-text)]">{fmtCompact(video.viewCount)}회 · {video.dateLabel} · {video.isShorts ? "쇼츠" : "일반 영상"}</div>
    </div>
  );
}

function RecentVideos({ videos, trackedVideos = [], onTrackVideo }) {
  const trackedIds = new Set(trackedVideos.map((item) => item.videoId));
  return (
    <section>
      <h3 className="mb-4 text-xl font-semibold">최근 영상</h3>
      <div className="grid gap-4 lg:grid-cols-2">
        {videos.map((video) => (
          <div
            key={video.videoId}
            className="group relative grid grid-cols-[140px_1fr] overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] transition hover:border-[color:var(--vp-accent)]/60 md:grid-cols-[180px_1fr]"
          >
            {/* 채널 발견 카드와 같은 규격 — 썸네일이 카드 왼쪽을 꽉 채운다 */}
            <a href={video.url} target="_blank" rel="noreferrer" className="relative block min-h-[120px] bg-[var(--vp-soft)]">
              <img className="absolute inset-0 h-full w-full object-cover" src={video.thumbnail} alt="" loading="lazy" decoding="async" />
              <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-xs text-white">{video.durationStr}</span>
            </a>
            <div className="min-w-0 p-4">
              <div className="flex items-start justify-between gap-2">
                <a href={video.url} target="_blank" rel="noreferrer" className="line-clamp-2 text-sm font-bold leading-snug transition-colors group-hover:text-[var(--vp-accent)]">{video.title}</a>
                {onTrackVideo && (
                  <button
                    type="button"
                    className={`shrink-0 rounded-md p-1 transition hover:bg-[var(--vp-soft)] ${
                      trackedIds.has(video.videoId) ? "text-[var(--vp-accent)]" : "text-[var(--vp-muted-text)]"
                    }`}
                    title={trackedIds.has(video.videoId) ? "추적 해제" : "영상 추적 — 성장 곡선을 계속 기록합니다"}
                    onClick={() => onTrackVideo(video)}
                  >
                    {trackedIds.has(video.videoId) ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-[var(--vp-muted-text)]">
                {video.isShorts && <span className="font-semibold text-[var(--vp-accent)]">SHORTS</span>}
                <span>조회 {fmtCompact(video.viewCount)}</span>
                <span>{fmtDate(video.publishedAt)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ActivityRow({ item, onAnalyze }) {
  return (
    <button
      className="flex w-full items-center gap-3 border-b border-black py-3 text-left hover:bg-[var(--vp-hover)]"
      onClick={() => onAnalyze(item.title, { channelId: item.channelId })}
    >
      <img className="size-12 border border-black object-cover" src={item.thumbnail} alt="" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{item.title}</div>
        <div className="text-xs text-[var(--vp-muted-text)]">
          기회 {item.scores?.gemScore || 0}점
          {Number.isFinite(Number(item.scores?.viewSubRatio)) && item.scores?.viewSubRatio > 0 ? ` · 조회/구독 ${Math.round(item.scores.viewSubRatio)}%` : ""}
          {item.subscriberCount ? ` · 구독 ${fmtCompact(item.subscriberCount)}` : ""} · {fmtDate(item.analyzedAt)}
        </div>
      </div>
      <ChevronRight className="size-4 text-[var(--vp-muted-text)]" />
    </button>
  );
}

function Segmented({ options, value, onChange, valueKey }) {
  return (
    <div className="grid gap-2 rounded-lg border-2 border-black bg-white p-1.5 md:grid-cols-3">
      {options.map((option) => {
        const optionValue = option[valueKey];
        return (
          <button
            key={optionValue}
            className={`rounded-lg px-4 py-3 text-sm font-bold transition ${
              value === optionValue
                ? "bg-black text-white"
                : "text-black hover:bg-[var(--vp-hover)]"
            }`}
            onClick={() => onChange(optionValue)}
          >
            {option.code && <span className="mr-2 text-xs text-[var(--vp-muted-text)]">{option.code}</span>}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function FilterGroup({ label, options, value, onChange, valueKey = "key" }) {
  return (
    <div className="px-4 py-3">
      <div className="mb-2 text-xs font-semibold text-[var(--vp-muted-text)]">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const optionValue = option[valueKey];
          const active = value === optionValue;
          const locked = Boolean(option.locked);
          return (
            <button
              key={optionValue}
              className={`rounded-md border px-3 py-1.5 text-sm transition ${
                active
                  ? "border-black bg-black font-semibold text-white"
                  : locked
                    ? "border-black bg-[var(--vp-soft)] text-[var(--vp-muted-text)] opacity-70"
                    : "border-black bg-transparent text-black hover:bg-[var(--vp-hover)]"
              }`}
              onClick={() => onChange(optionValue)}
            >
              {option.code && <span className="mr-1 text-xs text-[var(--vp-muted-text)]">{option.code}</span>}
              {option.label}
              {locked && <span className="ml-1 text-[10px] font-semibold text-[var(--vp-accent)]">Pro</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description, spin }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--vp-border)] bg-[var(--vp-soft)] px-5 py-14 text-center">
      <Icon className={`mb-4 size-8 text-[var(--vp-muted-text)] ${spin ? "animate-spin" : ""}`} />
      <h3 className="font-semibold text-[var(--vp-text)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[var(--vp-muted-text)]">{description}</p>
    </div>
  );
}

function SiteFooter({ onIntro, onLegal }) {
  return (
    <footer className="mt-12 border-t border-[var(--vp-border)] pb-6 pt-12 text-sm text-[var(--vp-text)]">
      {/* 상단: 워드마크(헤더와 동일 스타일) + 스레드 소셜 링크 */}
      <div className="flex items-start justify-between">
        <span className="text-lg font-extrabold tracking-[-0.045em] text-[var(--vp-text)]">CLIPSCOPE</span>
        {/* @ 아이콘 단독은 이메일·멘션과 구분이 안 된다(2026-08-15 사용자 지적) →
            공식 Threads 글리프(simple-icons) + 텍스트 라벨 알약형으로 */}
        <a
          href="https://www.threads.com/@clipscope.dev"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Threads @clipscope.dev"
          title="Threads에서 실측 데이터 글 보기"
          className="flex items-center gap-2 rounded-full border border-[var(--vp-border)] px-4 py-2 text-sm font-semibold text-[var(--vp-muted-text)] transition-colors hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]"
        >
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
            <path d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z" />
          </svg>
          Threads
        </a>
      </div>

      <div className="mt-6 grid gap-6 border-t border-[var(--vp-border)] pt-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-2 text-xs leading-5 text-[var(--vp-muted-text)]">
          <div>© 2026 클립스코프. All rights reserved.</div>
          {/* YouTube API 개발자 정책 III.A — API 사용 고지와 YouTube 약관·Google 개인정보처리방침 링크 (2026-10-15) */}
          <p>
            YouTube 채널·영상 데이터는 YouTube API Services를 통해 제공됩니다 ·{" "}
            <a className="underline underline-offset-4 hover:text-[var(--vp-text)]" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">
              YouTube 서비스 약관
            </a>{" "}
            ·{" "}
            <a className="underline underline-offset-4 hover:text-[var(--vp-text)]" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Google 개인정보처리방침
            </a>
          </p>
          <p>
            문의·탈퇴 요청:{" "}
            <a className="underline decoration-[var(--vp-muted-text)] underline-offset-4 transition-colors hover:text-[var(--vp-text)]" href="mailto:support@clipscope.co">
              support@clipscope.co
            </a>
          </p>
          {/* 사업자 정보 자리 — 상호·대표자·사업자등록번호·통신판매업 신고번호.
              결제 오픈(통신판매 개시) 시 전자상거래법 제13조에 따라 표기 필요.
              사용자가 정보 주면 여기에 한 줄로 채운다 (2026-08-15 자리만 확보) */}
        </div>
        <div className="flex flex-col gap-2 md:items-end">
          <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-[var(--vp-text)]">
            <button className="transition-colors hover:text-[var(--vp-muted-text)]" onClick={onIntro}>소개</button>
          </nav>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--vp-muted-text)]">
            {[
              ["terms", "이용약관"],
              ["privacy", "개인정보처리방침"],
              ["refund", "환불정책"],
            ].map(([key, label]) => (
              <a
                key={key}
                href={`/${key}`}
                className="transition-colors hover:text-[var(--vp-text)]"
                onClick={(event) => {
                  event.preventDefault();
                  onLegal(key);
                }}
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function LegalModal({ type, onClose }) {
  const content = LEGAL_CONTENT[type];
  if (!content) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <section className="max-h-[86vh] w-full max-w-3xl overflow-hidden rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--vp-border)] px-6 py-5">
          <div>
            <h2 className="mt-2 text-2xl font-semibold text-[var(--vp-text)]">{content.title}</h2>
            <p className="mt-1 text-sm text-[var(--vp-muted-text)]">시행일 {content.effectiveDate}</p>
          </div>
          <button className="rounded-lg border border-[var(--vp-border)] px-3 py-2 text-sm font-bold text-[var(--vp-text)] hover:bg-[var(--vp-soft)]" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="max-h-[64vh] overflow-y-auto px-6 py-5">
          <div className="space-y-5">
            {content.body.map(([title, text]) => (
              <div key={title} className="rounded-lg border border-[var(--vp-border)] bg-[var(--vp-soft)] p-4">
                <h3 className="font-semibold text-[var(--vp-text)]">{title}</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[var(--vp-text)]">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-lg border border-[var(--vp-accent)] bg-[var(--vp-accent-soft)] p-4 text-sm leading-7 text-[var(--vp-text)]">
            사업자 정보: 클립스코프 · 문의 support@clipscope.co
          </div>
        </div>
      </section>
    </div>
  );
}

export default App;



