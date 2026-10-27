// 노치 아크 게이지 — "값/한도" 형태의 데이터(API 사용량 등)용.
// 레퍼런스 API(21st.dev Gauge 사용례, 2026-08-30 사용자 제공)의 프롭 이름을 따르되 구현은 자체 SVG.
// 기본 팔레트는 vp 토큰 흑백 — 의미색(경고)이 필요할 때만 activeColor로 주입한다.
import { cn } from "@/lib/utils";

export function Gauge({
  value = 0, // 0~100 (%)
  centerValue = null, // 중앙 큰 숫자 (문자열 허용)
  defaultLabel = "", // 중앙 숫자 아래 보조 라벨
  size = 150,
  startAngle = -130, // 12시 기준 시계방향(도). -130~130 = 260° 아크, 아래가 트인 모양
  endAngle = 130,
  tickCount = 36,
  tickLength = 14,
  tickWidth = 5,
  notchCornerRadius = 2.5,
  inactiveFillOpacity = 0.4,
  activeColor = "var(--vp-accent)",
  inactiveColor = "var(--vp-border)",
  className,
}) {
  const safe = Math.max(0, Math.min(Number(value) || 0, 100));
  const center = size / 2;
  const radius = center - tickLength / 2 - 2;
  const sweep = endAngle - startAngle;
  const activeTicks = Math.round((safe / 100) * (tickCount - 1));

  return (
    <div className={cn("relative inline-block", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full" aria-hidden="true">
        {Array.from({ length: tickCount }, (_, i) => {
          const angle = startAngle + (i / (tickCount - 1)) * sweep;
          const active = safe > 0 && i <= activeTicks;
          return (
            <rect
              key={i}
              x={center - tickWidth / 2}
              y={center - radius - tickLength / 2}
              width={tickWidth}
              height={tickLength}
              rx={notchCornerRadius}
              fill={active ? activeColor : inactiveColor}
              opacity={active ? 1 : inactiveFillOpacity}
              transform={`rotate(${angle} ${center} ${center})`}
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        {centerValue !== null && (
          <div className="text-2xl font-extrabold tabular-nums tracking-[-0.02em] text-[var(--vp-text)]">{centerValue}</div>
        )}
        {defaultLabel ? <div className="mt-0.5 text-[11px] font-semibold text-[var(--vp-muted-text)]">{defaultLabel}</div> : null}
      </div>
    </div>
  );
}
