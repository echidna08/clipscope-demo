// 히든 채널 쇼케이스 — 오른쪽 채널 메뉴에 호버(모바일은 탭)하면 왼쪽 비주얼이 그 채널의
// 아바타를 GSAP 클립 리빌(확대 IN → 숨쉬기 → 축소 OUT 무한 루프)로 갈아 끼운다.
// 레퍼런스: 21st.dev connoisseur-stack-interactor (2026-08-29 사용자 제공, TSX→JSX 변환).
// 원본의 zinc/orange 팔레트는 vp 토큰으로 교체 — 이 저장소는 흑백 브랜드다.
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

// 채널 인덱스마다 다른 클립 모양을 쓴다 (세로 컬럼 / 벤토 / 3x3 그리드)
// 원본의 가로 바 셰이프는 햄버거 아이콘처럼 보여 교체함 (2026-08-29 사용자 피드백)
const CLIP_IDS = ["csc-clip-columns", "csc-clip-bento", "csc-clip-grid"];

// 유튜브 아바타 URL은 =sNN 크기 파라미터를 키워 고해상도로 받을 수 있다 (=s176 → =s800)
export function upscaleAvatar(url) {
  return (url || "").replace(/=s\d+/, "=s800");
}

export function ChannelClipShowcase({ items, header, footer, className }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const imageRef = useRef(null);
  const mainGroupRef = useRef(null);
  const masterTl = useRef(null);

  const createLoop = (index) => {
    const item = items[index];
    const clipId = CLIP_IDS[index % CLIP_IDS.length];
    const selector = `#${clipId} .path`;

    if (masterTl.current) masterTl.current.kill();

    if (imageRef.current) imageRef.current.setAttribute("href", item.image);
    if (mainGroupRef.current) mainGroupRef.current.setAttribute("clip-path", `url(#${clipId})`);

    gsap.set(selector, { scale: 0, transformOrigin: "50% 50%" });

    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1 });
    tl.to(selector, {
      scale: 1,
      duration: 0.8,
      stagger: { amount: 0.4, from: "random" },
      ease: "expo.out",
    })
      .to(selector, {
        scale: 1.05,
        duration: 1.5,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
        stagger: { amount: 0.2, from: "center" },
      })
      .to(selector, {
        scale: 0,
        duration: 0.6,
        stagger: { amount: 0.3, from: "edges" },
        ease: "expo.in",
      });

    masterTl.current = tl;
  };

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      createLoop(0);
    }, containerRef);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleItemActivate = (index) => {
    if (index === activeIndex) return;
    setActiveIndex(index);
    createLoop(index);
  };

  return (
    // 헤더는 그리드 밖 상단 전체 폭 — 그래야 아래 2단(비주얼/메뉴)이 items-start로
    // 같은 라인에서 시작한다. 헤더를 왼쪽 칸에 넣으면 메뉴 시작점이 헤더 높이만큼 어긋난다(8/29).
    <div ref={containerRef} className={className}>
      {header}
      <div className="mt-10 grid items-start gap-10 md:grid-cols-2 md:gap-16">
        {/* 왼쪽: 클립 리빌 비주얼 */}
        {/* 모바일(md 미만)에선 SVG 카드 덱을 숨긴다 — 호버가 없어 첫 채널 이미지 하나만 걸려 빈 카드로 보였다(2026-10-10 비평). 리스트에 아바타가 있어 정보 손실 없음 */}
        <div className="relative hidden items-center justify-center md:sticky md:top-24 md:flex">
          <div className="absolute h-[110%] w-[110%] rounded-full bg-[var(--vp-soft)] blur-[100px]" aria-hidden="true" />
          <svg viewBox="0 0 500 500" className="z-10 h-auto w-full max-w-[440px] drop-shadow-xl">
            <defs>
              <clipPath id="csc-clip-columns">
                <rect className="path" x="20" y="60" width="140" height="420" rx="12" />
                <rect className="path" x="180" y="20" width="140" height="420" rx="12" />
                <rect className="path" x="340" y="60" width="140" height="420" rx="12" />
              </clipPath>

              <clipPath id="csc-clip-bento">
                <rect className="path" x="20" y="20" width="200" height="280" rx="12" />
                <rect className="path" x="20" y="320" width="200" height="160" rx="12" />
                <rect className="path" x="240" y="20" width="240" height="140" rx="12" />
                <rect className="path" x="240" y="180" width="110" height="160" rx="12" />
                <rect className="path" x="370" y="180" width="110" height="160" rx="12" />
                <rect className="path" x="240" y="360" width="240" height="120" rx="12" />
              </clipPath>

              <clipPath id="csc-clip-grid">
                {Array.from({ length: 9 }).map((_, i) => (
                  <rect
                    key={i}
                    className="path"
                    x={(i % 3) * 160 + 20}
                    y={Math.floor(i / 3) * 160 + 20}
                    width="140"
                    height="140"
                    rx="4"
                  />
                ))}
              </clipPath>
            </defs>

            <g ref={mainGroupRef} clipPath={`url(#${CLIP_IDS[0]})`}>
              <image
                ref={imageRef}
                href={items[0].image}
                width="500"
                height="500"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
          </svg>
        </div>

        {/* 오른쪽: 채널 목록 메뉴 — 비주얼과 같은 라인에서 시작 */}
        <div>
          <ul className="flex flex-col gap-7">
          {items.map((item, index) => (
            <li
              key={item.num}
              onMouseEnter={() => handleItemActivate(index)}
              onClick={() => handleItemActivate(index)}
              className="group cursor-pointer"
            >
              <div className="flex items-start gap-5">
                <span
                  className={cn(
                    "mt-1.5 shrink-0 text-2xl font-extrabold tabular-nums transition-all duration-500",
                    activeIndex === index ? "scale-110 text-[var(--vp-accent)]" : "text-[var(--vp-muted-text)] opacity-50",
                  )}
                >
                  {item.num}
                </span>
                <div className="min-w-0 flex-1">
                  <h3
                    className={cn(
                      "truncate text-3xl font-black leading-tight tracking-[-0.03em] transition-all duration-500 md:text-4xl",
                      activeIndex === index
                        ? "translate-x-2 text-[var(--vp-text)] opacity-100"
                        : "translate-x-0 text-[var(--vp-muted-text)] opacity-40",
                    )}
                  >
                    {item.name}
                  </h3>
                  <div
                    className={cn(
                      "mt-1.5 text-xs transition-all duration-500",
                      activeIndex === index ? "translate-x-2 text-[var(--vp-muted-text)]" : "text-[var(--vp-muted-text)] opacity-40",
                    )}
                  >
                    {item.meta}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div
                    className={cn(
                      "text-2xl font-extrabold tabular-nums tracking-[-0.02em] transition-all duration-500",
                      activeIndex === index ? "text-[var(--vp-text)]" : "text-[var(--vp-muted-text)] opacity-40",
                    )}
                  >
                    {item.multipleLabel}
                  </div>
                  <div className={cn("text-[10px] text-[var(--vp-muted-text)] transition-opacity duration-500", activeIndex === index ? "opacity-100" : "opacity-40")}>
                    구독자 대비
                  </div>
                </div>
              </div>
            </li>
          ))}
          </ul>
          {footer}
        </div>
      </div>
    </div>
  );
}
