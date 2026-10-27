import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  Flame,
  Folder,
  Gem,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

// 앱 사이드바 내비 — key는 App.jsx TABS의 key와 반드시 일치해야 한다.
// 평면 7개 나열 대신 그룹 헤딩으로 정보 구조를 잡는다.
const NAV_GROUPS = [
  {
    items: [{ key: "dashboard", label: "대시보드", icon: BarChart3 }],
  },
  {
    heading: "탐색",
    items: [
      { key: "top", label: "Shorts 300", icon: Flame },
      { key: "tags", label: "태그별 인기", icon: TrendingUp },
      { key: "discover", label: "채널 발견", icon: Gem },
    ],
  },
  {
    heading: "분석",
    items: [{ key: "explore", label: "채널 분석", icon: Search }],
  },
  {
    heading: "내 공간",
    items: [
      { key: "activity", label: "내 활동", icon: Folder },
      { key: "mypage", label: "마이페이지", icon: UserRound },
    ],
  },
];

const FLAT_NAV = NAV_GROUPS.flatMap((group) => group.items);

// 무료 보기(2026-10-14)에서 잠기는 탭 — App.jsx FREE_LOCKED_TABS와 같은 목록
const FREE_LOCKED_KEYS = new Set(["explore", "discover", "tags", "activity"]);

function planLabel(accessPlan, canUseService, freeView) {
  if (accessPlan === "pro") return "Pro 플랜";
  if (accessPlan === "starter") return "Starter 플랜";
  if (freeView) return "무료 보기";
  return canUseService ? "체험 이용 중" : "미인증";
}

// 템플릿의 WorkspaceSwitcher를 국가 전환으로 재활용 — Pro 국가(JP/US)는 자물쇠 표시.
function RegionSwitcher({ regions, region, accessPlan, canUseService, freeView, collapsed, onSelect }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const current = regions.find((item) => item.code === region) || regions[0];

  useEffect(() => {
    if (!open) return;
    function onOutside(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className={cn(
          "group flex w-full items-center rounded-lg px-2 py-2 text-left transition-colors hover:bg-[var(--vp-hover)]",
          collapsed ? "justify-center px-0" : "justify-between",
        )}
        title={collapsed ? `보드 국가: ${current.label}` : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-md bg-[var(--vp-accent)] text-[12px] font-bold text-[var(--vp-on-accent)]">
            {current.code}
          </div>
          {!collapsed && (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[13px] font-semibold leading-none text-[var(--vp-text)]">
                {current.label} 보드
              </span>
              <span className="mt-1 text-[11px] leading-none text-[var(--vp-muted-text)]">
                {planLabel(accessPlan, canUseService, freeView)}
              </span>
            </div>
          )}
        </div>
        {!collapsed && (
          <ChevronDown className="size-4 shrink-0 text-[var(--vp-muted-text)] transition-colors group-hover:text-[var(--vp-text)]" strokeWidth={1.5} />
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-[52px] z-40 w-full min-w-[200px] rounded-lg border border-[var(--vp-border)] bg-[var(--vp-panel)] py-1 shadow-xl animate-in fade-in zoom-in-95 duration-100">
          {regions.map((item) => {
            const locked = item.plan === "pro" && accessPlan !== "pro";
            const active = item.code === region;
            return (
              <button
                key={item.code}
                type="button"
                className={cn(
                  "mx-1 flex w-[calc(100%-8px)] items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition-colors",
                  active
                    ? "bg-[var(--vp-accent-soft)] font-medium text-[var(--vp-accent)]"
                    : "text-[var(--vp-text)] hover:bg-[var(--vp-hover)]",
                )}
                onClick={() => {
                  setOpen(false);
                  onSelect(item.code);
                }}
              >
                <span className="flex items-center gap-2">
                  <span className="w-6 text-[11px] font-bold text-[var(--vp-muted-text)]">{item.code}</span>
                  {item.label}
                </span>
                {locked && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--vp-muted-text)]">
                    <Lock className="size-3" strokeWidth={2} />
                    Pro
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NavButton({ item, active, collapsed, onSelect, locked = false }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-md py-[7px] text-left text-[13px] transition-colors",
        collapsed ? "justify-center px-0" : "px-2.5",
        active
          ? "bg-black font-semibold text-white"
          : "text-[var(--vp-text)] hover:bg-[var(--vp-hover)]",
      )}
      title={collapsed ? item.label : undefined}
      onClick={() => onSelect(item.key)}
    >
      <Icon
        className={cn(
          "size-4 shrink-0 transition-colors",
          active ? "text-white" : "text-[var(--vp-text)]",
        )}
        strokeWidth={1.5}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && locked && <Lock className={cn("ml-auto size-3.5 shrink-0", active ? "text-white" : "text-[var(--vp-muted-text)]")} strokeWidth={1.75} aria-label="이용권 필요" />}
    </button>
  );
}

export function WorkspaceSidebar({
  activeTab,
  setActiveTab,
  regions,
  region,
  onRegionSelect,
  accessPlan,
  canUseService,
  freeView = false,
  quotaUsage,
  onIntro,
  onPricing,
}) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("cs-sidebar-collapsed") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("cs-sidebar-collapsed", collapsed ? "1" : "0");
    } catch {
      // 사파리 프라이빗 모드 등 저장 불가 환경 — 접힘 상태만 세션 한정으로 동작
    }
  }, [collapsed]);

  return (
    <aside className="min-h-full border-b border-[var(--vp-border)] bg-[var(--vp-panel)] lg:border-b-0 lg:border-r">
      {/* 모바일(<lg): 기존 동작 유지 — 가로 칩 나열 */}
      <nav className="grid grid-cols-2 gap-1 p-3 sm:grid-cols-4 lg:hidden">
        {FLAT_NAV.map((item) => (
          <NavButton key={item.key} item={item} active={activeTab === item.key} collapsed={false} onSelect={setActiveTab} locked={freeView && FREE_LOCKED_KEYS.has(item.key)} />
        ))}
      </nav>

      {/* 데스크톱(lg+): 그룹 사이드바 + 접기 */}
      <div
        className={cn(
          "hidden min-h-full flex-col p-3 transition-[width] duration-300 ease-in-out lg:flex",
          collapsed ? "w-[68px]" : "w-[240px]",
        )}
      >
        <RegionSwitcher
          regions={regions}
          region={region}
          accessPlan={accessPlan}
          canUseService={canUseService}
          freeView={freeView}
          collapsed={collapsed}
          onSelect={onRegionSelect}
        />

        <div className="mt-3 flex flex-1 flex-col gap-4 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_GROUPS.map((group, index) => (
            <div key={group.heading || index} className="flex flex-col gap-0.5">
              {group.heading && !collapsed && (
                <span className="mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--vp-muted-text)] opacity-60">
                  {group.heading}
                </span>
              )}
              {group.heading && collapsed && index > 0 && <div className="mx-2 mb-1 h-px bg-[var(--vp-border)]" />}
              {group.items.map((item) => (
                <NavButton key={item.key} item={item} active={activeTab === item.key} collapsed={collapsed} onSelect={setActiveTab} locked={freeView && FREE_LOCKED_KEYS.has(item.key)} />
              ))}
            </div>
          ))}
        </div>

        <div className="mt-auto border-t border-[var(--vp-border)] pt-3">
          {!collapsed && (
            <>
              <div className="flex items-center justify-between px-2 text-[12px] text-[var(--vp-muted-text)]">
                <span>{canUseService ? "코드 인증 완료" : "인증 필요"}</span>
                <span>{quotaUsage?.searchCalls || 0}회</span>
              </div>
              <div className="mt-2 flex gap-3 px-2">
                <button className="text-[12px] text-[var(--vp-muted-text)] transition-colors hover:text-[var(--vp-text)]" onClick={onIntro}>
                  소개
                </button>
                <button className="text-[12px] text-[var(--vp-muted-text)] transition-colors hover:text-[var(--vp-text)]" onClick={onPricing}>
                  요금제
                </button>
              </div>
            </>
          )}
          <button
            type="button"
            className={cn(
              "mt-2 flex items-center gap-2 rounded-md py-[7px] text-[12px] text-[var(--vp-muted-text)] transition-colors hover:bg-[var(--vp-hover)] hover:text-[var(--vp-text)]",
              collapsed ? "w-full justify-center px-0" : "w-full px-2.5",
            )}
            title={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" strokeWidth={1.5} />
            ) : (
              <>
                <PanelLeftClose className="size-4" strokeWidth={1.5} />
                접기
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
